package requestplugin

import (
	"bytes"
	"cmp"
	"context"
	"errors"
	"fmt"
	"maps"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/i18n"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/pkg/jsplugin"
	"github.com/QuantumNous/new-api/pkg/requestpatch"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
	"github.com/QuantumNous/new-api/relaykit/types"
	"github.com/QuantumNous/new-api/setting/request_plugin_setting"

	"github.com/gin-gonic/gin"
	"github.com/tidwall/gjson"
)

// StageResponse is the stage name of response transform hooks in steps and records.
const StageResponse = jsplugin.ResponseHook

const (
	responseUndecided = iota
	responsePassing
	responseStream
	responseWhole
)

type responseTarget struct {
	instance    *request_plugin_setting.Instance
	plugin      *jsplugin.LoadedPlugin
	skipped     bool
	action      string
	effects     int
	changes     []relaycommon.RequestPluginChange
	moreChanges int
	headers     *relaycommon.RequestPluginHeaderChange
	findings    []relaycommon.RequestPluginFinding
	notice      jsplugin.LocalizedText
	duration    time.Duration
	errClass    string
	detail      string
	rejected    string
	unchecked   bool
	stepIdx     int
	recordIdx   int
}

type responseStop struct {
	instance string
	code     string
	message  string
	failed   bool
	class    string
	detail   string
}

type responseWriter struct {
	gin.ResponseWriter
	c         *gin.Context
	info      *relaycommon.RelayInfo
	format    types.RelayFormat
	plan      *Plan
	instances []*request_plugin_setting.Instance
	targets   []*responseTarget
	ctx       context.Context
	parent    context.Context
	cancel    context.CancelFunc
	call      Call
	mu        sync.Mutex
	mode      int
	status    int
	buffer    []byte
	stopped   bool
	stop      *responseStop
}

func (w *responseWriter) WriteHeader(code int) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if code <= 0 {
		return
	}
	if w.mode == responseUndecided || w.mode == responseWhole {
		w.status = code
		return
	}
	w.ResponseWriter.WriteHeader(code)
}

func (w *responseWriter) WriteHeaderNow() {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.mode == responseUndecided {
		w.decide()
	}
	if w.mode != responseWhole {
		w.ResponseWriter.WriteHeaderNow()
	}
}

func (w *responseWriter) Write(data []byte) (int, error) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.stopped {
		return len(data), nil
	}
	if w.mode == responseUndecided {
		w.decide()
	}
	switch w.mode {
	case responseStream:
		w.buffer = append(w.buffer, data...)
		w.processEvents()
		return len(data), nil
	case responseWhole:
		w.buffer = append(w.buffer, data...)
		if w.wholeComplete() {
			w.finishWhole()
		}
		return len(data), nil
	}
	return w.ResponseWriter.Write(data)
}

func (w *responseWriter) WriteString(text string) (int, error) {
	return w.Write([]byte(text))
}

func (w *responseWriter) Flush() {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.mode == responseUndecided || w.mode == responseWhole || w.stopped {
		return
	}
	w.ResponseWriter.Flush()
}

func (w *responseWriter) Status() int {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.status != 0 {
		return w.status
	}
	return w.ResponseWriter.Status()
}

func (w *responseWriter) Written() bool {
	w.mu.Lock()
	defer w.mu.Unlock()
	return w.ResponseWriter.Written() || len(w.buffer) > 0
}

func (w *responseWriter) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

func (w *responseWriter) decide() {
	w.call = attemptCall(w.c, w.info)
	w.call.Format = string(w.format)
	header := w.ResponseWriter.Header()
	mediaType := strings.ToLower(strings.TrimSpace(strings.Split(header.Get("Content-Type"), ";")[0]))
	status := cmp.Or(w.status, http.StatusOK)
	encoding := strings.ToLower(header.Get("Content-Encoding"))
	switch {
	case status < 200 || status > 299:
		w.mode = responsePassing
	case encoding != "" && encoding != "identity":
		w.mode = responsePassing
		w.markUnchecked()
		w.syncAudit()
	case mediaType == "text/event-stream":
		w.mode = responseStream
	case mediaType == "application/json" || strings.HasSuffix(mediaType, "+json"):
		w.mode = responseWhole
		return
	default:
		w.mode = responsePassing
		w.markUnchecked()
		w.syncAudit()
	}
	if w.status != 0 {
		w.ResponseWriter.WriteHeader(w.status)
		w.status = 0
	}
}

func (w *responseWriter) markUnchecked() {
	for _, target := range w.targets {
		target.unchecked = true
		if target.action == "" {
			target.action = "unchecked"
		}
	}
}

func (w *responseWriter) wholeComplete() bool {
	if length, err := strconv.Atoi(w.ResponseWriter.Header().Get("Content-Length")); err == nil && length >= 0 {
		return len(w.buffer) >= length
	}
	return gjson.ValidBytes(w.buffer)
}

func (w *responseWriter) finishWhole() {
	body := w.buffer
	w.buffer, w.mode = nil, responsePassing
	status := cmp.Or(w.status, http.StatusOK)
	w.status = 0
	if !gjson.ValidBytes(body) {
		w.markUnchecked()
		w.syncAudit()
		w.ResponseWriter.WriteHeader(status)
		_, _ = w.ResponseWriter.Write(body)
		return
	}
	patched, ok := w.runTargets(false, status, "", body, w.ResponseWriter.Header())
	w.syncAudit()
	if !ok {
		w.stopped = true
		apiErr := w.stopError()
		encoded, _ := common.Marshal(replyErrorBody(w.c, w.format, apiErr))
		header := w.ResponseWriter.Header()
		header.Set("Content-Type", "application/json; charset=utf-8")
		header.Set("Content-Length", strconv.Itoa(len(encoded)))
		w.ResponseWriter.WriteHeader(apiErr.StatusCode)
		_, _ = w.ResponseWriter.Write(encoded)
		return
	}
	if w.ResponseWriter.Header().Get("Content-Length") != "" {
		w.ResponseWriter.Header().Set("Content-Length", strconv.Itoa(len(patched)))
	}
	w.ResponseWriter.WriteHeader(status)
	_, _ = w.ResponseWriter.Write(patched)
}

func (w *responseWriter) processEvents() {
	for !w.stopped && w.mode == responseStream {
		end, size := bytes.Index(w.buffer, []byte("\n\n")), 2
		if crlf := bytes.Index(w.buffer, []byte("\r\n\r\n")); crlf >= 0 && (end < 0 || crlf < end) {
			end, size = crlf, 4
		}
		if end < 0 {
			return
		}
		block := bytes.Clone(w.buffer[:end+size])
		w.buffer = w.buffer[end+size:]
		w.processEvent(block, size == 4)
	}
}

func (w *responseWriter) processEvent(block []byte, crlf bool) {
	var lines []string
	var data []string
	eventName := ""
	for line := range strings.SplitSeq(strings.TrimRight(string(block), "\r\n"), "\n") {
		line = strings.TrimSuffix(line, "\r")
		if line == "" {
			continue
		}
		field, value, _ := strings.Cut(line, ":")
		trimmed := strings.TrimPrefix(value, " ")
		if field == "data" {
			data = append(data, trimmed)
			if len(data) == 1 {
				lines = append(lines, "")
			}
			continue
		}
		if field == "event" {
			eventName = trimmed
		}
		lines = append(lines, line)
	}
	if len(data) == 0 {
		_, _ = w.ResponseWriter.Write(block)
		return
	}
	payload := strings.Join(data, "\n")
	if payload == "[DONE]" || !gjson.Valid(payload) {
		_, _ = w.ResponseWriter.Write(block)
		return
	}
	status := cmp.Or(w.ResponseWriter.Status(), http.StatusOK)
	original := []byte(payload)
	patched, ok := w.runTargets(true, status, eventName, original, nil)
	w.syncAudit()
	if !ok {
		w.stopStream()
		return
	}
	if bytes.Equal(patched, original) {
		_, _ = w.ResponseWriter.Write(block)
	} else {
		_, _ = w.ResponseWriter.Write(rebuildSSEBlock(lines, patched, crlf))
	}
	if w.allSkipped() {
		if len(w.buffer) > 0 {
			_, _ = w.ResponseWriter.Write(w.buffer)
			w.buffer = nil
		}
		w.mode = responsePassing
	}
}

func rebuildSSEBlock(lines []string, payload []byte, crlf bool) []byte {
	sep := "\n"
	if crlf {
		sep = "\r\n"
	}
	var out bytes.Buffer
	for _, line := range lines {
		if line == "" {
			out.WriteString("data: ")
			out.Write(payload)
			out.WriteString(sep)
			continue
		}
		out.WriteString(line)
		out.WriteString(sep)
	}
	out.WriteString(sep)
	return out.Bytes()
}

func (w *responseWriter) allSkipped() bool {
	for _, target := range w.targets {
		if !target.skipped {
			return false
		}
	}
	return true
}

func (w *responseWriter) runTargets(stream bool, status int, eventName string, body []byte, header http.Header) ([]byte, bool) {
	current := body
	var headerSnap map[string]string
	if !stream && header != nil {
		headerSnap = make(map[string]string, len(header))
		for k := range header {
			headerSnap[k] = header.Get(k)
		}
	}
	for _, target := range w.targets {
		if target.skipped {
			continue
		}
		call := w.call
		tctx := jsplugin.TransformContext{
			Stage:         StageResponse,
			Format:        call.Format,
			Path:          call.Path,
			Model:         call.Model,
			UpstreamModel: call.UpstreamModel,
			Group:         call.Group,
			Channel:       call.Channel,
			Attempt:       call.Attempt,
			User:          call.User,
			Token:         call.Token,
			Instance:      jsplugin.TransformInstance{ID: target.instance.ID, Name: target.instance.Name},
			Config:        target.instance.Config,
		}
		started := time.Now()
		res, err := target.plugin.CallResponse(w.ctx, tctx, jsplugin.TransformResponse{
			Stream:  stream,
			Status:  status,
			Event:   eventName,
			Body:    current,
			Headers: headerSnap,
		})
		target.duration += time.Since(started)
		if err != nil {
			class := jsplugin.TransformErrorFailed
			var transformErr *jsplugin.TransformError
			if errors.As(err, &transformErr) {
				class = transformErr.Class
			}
			detail := class + ": " + err.Error()
			if transformErr != nil && transformErr.Thrown != "" {
				detail += ": " + transformErr.Thrown
			}
			if !w.handleTargetFailure(target, class, detail) {
				return nil, false
			}
			continue
		}
		switch res.Action {
		case "pass":
			target.skipped = true
			if target.action == "" {
				target.action = "continue"
			}
			continue
		case "stop":
			target.action = "stop"
			target.rejected = res.Code
			w.mergeTargetMeta(target, res.Findings, res.Notice)
			w.stop = &responseStop{
				instance: target.instance.ID,
				code:     res.Code,
				message:  res.Message,
			}
			return nil, false
		}
		if target.action == "" {
			target.action = "continue"
		}
		w.mergeTargetMeta(target, res.Findings, res.Notice)
		if res.Effects == nil {
			continue
		}
		allowed := []string{requestpatch.EffectJSONPatch}
		if !stream {
			allowed = append(allowed, requestpatch.EffectHeaderPatch)
		}
		effects, err := requestpatch.DecodeTransformEffects(res.Effects, allowed...)
		if err != nil {
			if !w.handleTargetFailure(target, errorInvalidEffect, err.Error()) {
				return nil, false
			}
			continue
		}
		before := current
		var hdr http.Header
		if !stream {
			hdr = header.Clone()
		}
		patched, nextHeader, err := requestpatch.Apply(current, hdr, effects, requestpatch.IsProtectedHeader)
		if err != nil {
			if !w.handleTargetFailure(target, errorInvalidEffect, err.Error()) {
				return nil, false
			}
			continue
		}
		current = patched
		if w.info != nil {
			syncRewrittenResponseModel(w.info, effects, current)
		}
		if !stream && header != nil {
			for k := range header {
				delete(header, k)
			}
			for k, vals := range nextHeader {
				header[k] = vals
			}
			headerSnap = make(map[string]string, len(header))
			for k := range header {
				headerSnap[k] = header.Get(k)
			}
			if hc := describeHeaders(effects); hc != nil {
				target.headers = hc
			}
		}
		target.effects += len(effects)
		changes, more := describeChanges(effects, before, current, false)
		for _, ch := range changes {
			if slices.ContainsFunc(target.changes, func(existing relaycommon.RequestPluginChange) bool {
				return sameRecordChange(existing, ch)
			}) {
				continue
			}
			if len(target.changes) < maxRecordChanges {
				target.changes = append(target.changes, ch)
			} else {
				more++
			}
		}
		target.moreChanges += more
	}
	return current, true
}

// sameRecordChange reports whether two recorded changes describe the same
// operation on the same value, so stream chunks that patch identically keep
// one log line.
func sameRecordChange(a, b relaycommon.RequestPluginChange) bool {
	if a.Op != b.Op || a.Pointer != b.Pointer || a.From != b.From || a.Type != b.Type || !bytes.Equal(a.Value, b.Value) {
		return false
	}
	if (a.Length == nil) != (b.Length == nil) {
		return false
	}
	return a.Length == nil || *a.Length == *b.Length
}

func (w *responseWriter) handleTargetFailure(target *responseTarget, class, detail string) bool {
	target.action = "fail"
	target.errClass = class
	target.detail = detail
	if target.plugin.Meta.Optional {
		target.skipped = true
		logger.LogWarn(w.c, common.LogText("optional request plugin instance %s (%s) failed at %s: %s", target.instance.ID, target.instance.Plugin, StageResponse, class))
		return true
	}
	target.rejected = string(types.ErrorCodeRequestPluginFailed)
	w.stop = &responseStop{
		instance: target.instance.ID,
		failed:   true,
		class:    class,
		detail:   detail,
	}
	return false
}

func (w *responseWriter) mergeTargetMeta(target *responseTarget, findings []jsplugin.TransformFinding, notice jsplugin.LocalizedText) {
	if len(notice) > 0 {
		target.notice = maps.Clone(notice)
	}
	for _, f := range findings {
		idx := slices.IndexFunc(target.findings, func(item relaycommon.RequestPluginFinding) bool {
			return item.Rule == f.Rule && item.Category == f.Category
		})
		if idx < 0 {
			target.findings = append(target.findings, relaycommon.RequestPluginFinding{
				Rule:     f.Rule,
				Category: f.Category,
				Count:    f.Count,
			})
		} else {
			target.findings[idx].Count += f.Count
		}
	}
}

func (w *responseWriter) stopError() *types.NewAPIError {
	stop := w.stop
	var apiErr *types.NewAPIError
	if stop.failed {
		logger.LogWarn(w.c, common.LogText("request plugin instance %s (%s) failed at %s: %s", stop.instance, w.targetPlugin(stop.instance), StageResponse, stop.class))
		apiErr = types.NewErrorWithStatusCode(errors.New(i18n.T(w.c, i18n.MsgRelayRequestPluginFailed)), types.ErrorCodeRequestPluginFailed, http.StatusInternalServerError, types.ErrOptionWithSkipRetry())
	} else {
		message := stop.message
		if message == "" {
			message = i18n.T(w.c, i18n.MsgRelayResponseRejected)
		}
		apiErr = types.NewErrorWithStatusCode(fmt.Errorf("%s (code: %s)", message, stop.code), types.ErrorCodeResponseRejected, http.StatusBadRequest, types.ErrOptionWithSkipRetry())
	}
	apiErr.SetMessage(common.MessageWithRequestId(apiErr.Error(), w.c.GetString(common.RequestIdKey)))
	return apiErr
}

func (w *responseWriter) targetPlugin(instance string) string {
	for _, target := range w.targets {
		if target.instance.ID == instance {
			return target.instance.Plugin
		}
	}
	return ""
}

func (w *responseWriter) stopStream() {
	w.stopped, w.buffer = true, nil
	apiErr := w.stopError()
	encoded, _ := common.Marshal(replyErrorBody(w.c, w.format, apiErr))
	if w.format == types.RelayFormatClaude {
		_, _ = w.ResponseWriter.Write([]byte("event: error\ndata: " + string(encoded) + "\n\n"))
	} else {
		_, _ = w.ResponseWriter.Write([]byte("data: " + string(encoded) + "\n\ndata: [DONE]\n\n"))
	}
	w.ResponseWriter.Flush()
	w.cancel()
}

func (w *responseWriter) finish() {
	w.mu.Lock()
	switch w.mode {
	case responseWhole:
		w.finishWhole()
	case responseStream:
		if !w.stopped && len(w.buffer) > 0 {
			_, _ = w.ResponseWriter.Write(w.buffer)
			w.buffer = nil
		}
	case responseUndecided:
		if w.status != 0 {
			w.ResponseWriter.WriteHeader(w.status)
			w.status = 0
		}
	}
	stopped := w.stopped
	w.mode = responsePassing
	w.mu.Unlock()
	if stopped {
		return
	}
	if w.c.Writer == gin.ResponseWriter(w) {
		w.c.Writer = w.ResponseWriter
	}
	w.c.Request = w.c.Request.WithContext(w.parent)
	w.cancel()
}

func (w *responseWriter) appendAudit() {
	w.mu.Lock()
	defer w.mu.Unlock()
	w.syncAudit()
}

func (w *responseWriter) syncAudit() {
	if w.info == nil {
		return
	}
	for _, target := range w.targets {
		if target.action == "" {
			continue
		}
		step := relaycommon.RequestPluginStep{
			Instance:   target.instance.ID,
			Name:       target.instance.Name,
			Plugin:     target.instance.Plugin,
			Version:    target.plugin.Meta.Version,
			Stage:      StageResponse,
			Action:     target.action,
			Effects:    target.effects,
			Findings:   slices.Clone(target.findings),
			DurationMS: target.duration.Milliseconds(),
			Error:      target.errClass,
		}
		if target.stepIdx >= 0 && target.stepIdx < len(w.info.RequestPluginSteps) {
			w.info.RequestPluginSteps[target.stepIdx] = step
		} else {
			target.stepIdx = len(w.info.RequestPluginSteps)
			w.info.RequestPluginSteps = append(w.info.RequestPluginSteps, step)
		}
		entry := relaycommon.RequestPluginRecord{
			Plugin:      target.instance.Plugin,
			Name:        pluginName(target.plugin.Meta),
			Stage:       StageResponse,
			Unchecked:   target.unchecked,
			Changes:     slices.Clone(target.changes),
			MoreChanges: target.moreChanges,
			Headers:     target.headers,
		}
		for _, f := range target.findings {
			category := cmp.Or(f.Category, f.Rule)
			idx := slices.IndexFunc(entry.Findings, func(item relaycommon.RequestPluginCount) bool { return item.Category == category })
			if idx < 0 {
				entry.Findings = append(entry.Findings, relaycommon.RequestPluginCount{Category: category, Count: f.Count})
			} else {
				entry.Findings[idx].Count += f.Count
			}
		}
		if len(target.notice) > 0 {
			entry.Notice = maps.Clone(target.notice)
		}
		if target.rejected != "" {
			entry.Rejected = &relaycommon.RequestPluginRejected{Code: target.rejected}
		}
		if recorded(entry) {
			if target.recordIdx >= 0 && target.recordIdx < len(w.info.RequestPluginRecord) {
				w.info.RequestPluginRecord[target.recordIdx] = entry
			} else {
				target.recordIdx = len(w.info.RequestPluginRecord)
				w.info.RequestPluginRecord = append(w.info.RequestPluginRecord, entry)
			}
		}
	}
}

var responseModelJSONPointers = []struct {
	pointer string
	gjson   string
}{
	{pointer: "/model", gjson: "model"},
	{pointer: "/modelVersion", gjson: "modelVersion"},
	{pointer: "/message/model", gjson: "message.model"},
	{pointer: "/response/model", gjson: "response.model"},
}

func syncRewrittenResponseModel(info *relaycommon.RelayInfo, effects []requestpatch.Effect, body []byte) {
	for _, effect := range effects {
		if effect.Type != requestpatch.EffectJSONPatch {
			continue
		}
		for _, op := range effect.Ops {
			if op.Op != "add" && op.Op != "replace" && op.Op != "move" && op.Op != "copy" {
				continue
			}
			for _, field := range responseModelJSONPointers {
				if op.Path == field.pointer || op.Path == "" {
					if val := gjson.GetBytes(body, field.gjson); val.Type == gjson.String && val.Str != "" {
						info.OverrideResponseModel(val.Str)
					}
				}
			}
		}
	}
}
