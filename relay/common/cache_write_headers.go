package common

import (
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/MoeForge/moego/ojson"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/gin-gonic/gin"
)

const (
	HeaderMshCacheWriteTokens5m = "Msh-Usage-Cache-Write-Tokens-5m"
	HeaderMshCacheWriteTokens1h = "Msh-Usage-Cache-Write-Tokens-1h"
)

// ExtractRequestedCacheWriteTTL inspects the incoming client request DTO
// before outbound plugins rewrite it, returning "5m" or "1h" when the request
// asks for a 5-minute or 1-hour cache write TTL.
func ExtractRequestedCacheWriteTTL(request dto.Request) string {
	switch req := request.(type) {
	case *dto.GeneralOpenAIRequest:
		if req == nil {
			return ""
		}
		if ttl := normalizeCacheWriteTTL(ojson.GetBytes(req.PromptCacheOptions, "ttl").String()); ttl != "" {
			return ttl
		}
		if ttl := normalizeCacheWriteTTL(ojson.ParseBytes(req.PromptCacheRetention).String()); ttl != "" {
			return ttl
		}
	case *dto.OpenAIResponsesRequest:
		if req == nil {
			return ""
		}
		if ttl := normalizeCacheWriteTTL(ojson.GetBytes(req.PromptCacheOptions, "ttl").String()); ttl != "" {
			return ttl
		}
		if ttl := normalizeCacheWriteTTL(ojson.ParseBytes(req.PromptCacheRetention).String()); ttl != "" {
			return ttl
		}
	case *dto.ClaudeRequest:
		if req == nil {
			return ""
		}
		if ttl := normalizeCacheWriteTTL(ojson.GetBytes(req.CacheControl, "ttl").String()); ttl != "" {
			return ttl
		}
		return extractClaudeCacheControlTTL(req)
	}
	return ""
}

func extractClaudeCacheControlTTL(req *dto.ClaudeRequest) string {
	found5m := false
	scanItems := func(items any) string {
		arr, ok := items.([]any)
		if !ok {
			return ""
		}
		for _, item := range arr {
			m, ok := item.(map[string]any)
			if !ok {
				continue
			}
			if cc, ok := m["cache_control"].(map[string]any); ok {
				if ttlStr, ok := cc["ttl"].(string); ok {
					if ttl := normalizeCacheWriteTTL(ttlStr); ttl == "1h" {
						return "1h"
					} else if ttl == "5m" {
						found5m = true
					}
				}
			}
		}
		return ""
	}

	if ttl := scanItems(req.System); ttl == "1h" {
		return "1h"
	}
	for _, msg := range req.Messages {
		if ttl := scanItems(msg.Content); ttl == "1h" {
			return "1h"
		}
	}
	if ttl := scanItems(req.Tools); ttl == "1h" {
		return "1h"
	}
	if found5m {
		return "5m"
	}
	return ""
}

func normalizeCacheWriteTTL(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "5m":
		return "5m"
	case "1h":
		return "1h"
	default:
		return ""
	}
}

func isKimiK3Model(model string) bool {
	lower := strings.ToLower(strings.TrimSpace(model))
	return strings.Contains(lower, "kimi-k3")
}

func isKimiK3Request(info *RelayInfo) bool {
	if info == nil {
		return false
	}
	if info.ChannelMeta != nil && isKimiK3Model(info.UpstreamModelName) {
		return true
	}
	return isKimiK3Model(info.OriginModelName)
}

func parseMshCacheWriteTokenHeader(header http.Header, name string) (int, bool) {
	if header == nil {
		return 0, false
	}
	raw := strings.TrimSpace(header.Get(name))
	if raw == "" {
		return 0, false
	}
	parsed, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || parsed < 0 {
		return 0, false
	}
	if parsed > math.MaxInt32 {
		parsed = math.MaxInt32
	}
	return int(parsed), true
}

func hasCacheTTLRewrite(info *RelayInfo) bool {
	if info == nil {
		return false
	}
	for _, entry := range info.RequestPluginRecord {
		if entry.Plugin == "cache-ttl-rewrite" && !entry.Unchecked && (len(entry.Changes) > 0 || len(entry.Findings) > 0) {
			return true
		}
	}
	return false
}

func saturateCacheWriteSum(a, b int) int {
	a = max(a, 0)
	b = max(b, 0)
	return int(min(int64(a)+int64(b), int64(math.MaxInt32)))
}

// ApplyCacheWriteHeaderUsage reconciles upstream Msh-Usage-Cache-Write-Tokens-*
// headers (5m / 1h) into dto.Usage. When cache-ttl-rewrite rewrote the
// client's 5m/1h TTL (e.g. to 30m), upstream cache-write tokens are remapped
// back to the client's originally requested 5m/1h bucket so billing, headers,
// and response bodies stay consistent with the client's request. Otherwise,
// when an upstream does not emit those headers and only reports aggregate
// cache_write_tokens, the client's original requested TTL (or default 5m for
// Kimi/Moonshot requests) maps those tokens into the 5m / 1h billing split.
func ApplyCacheWriteHeaderUsage(info *RelayInfo, resp *http.Response, usage *dto.Usage) bool {
	if usage == nil {
		return false
	}

	var header http.Header
	if resp != nil {
		header = resp.Header
	}
	v5m, has5m := parseMshCacheWriteTokenHeader(header, HeaderMshCacheWriteTokens5m)
	v1h, has1h := parseMshCacheWriteTokenHeader(header, HeaderMshCacheWriteTokens1h)

	if isKimiK3Request(info) && hasCacheTTLRewrite(info) {
		total := usage.PromptTokensDetails.CacheCreationTokensTotal()
		if usage.PromptTokensDetails.CacheWriteTokensDetails != nil && usage.PromptTokensDetails.CacheWriteTokensDetails.TTL30mTokens > total {
			total = usage.PromptTokensDetails.CacheWriteTokensDetails.TTL30mTokens
		}
		if usage.InputTokensDetails != nil {
			if inputTotal := usage.InputTokensDetails.CacheCreationTokensTotal(); inputTotal > total {
				total = inputTotal
			}
			if usage.InputTokensDetails.CacheWriteTokensDetails != nil && usage.InputTokensDetails.CacheWriteTokensDetails.TTL30mTokens > total {
				total = usage.InputTokensDetails.CacheWriteTokensDetails.TTL30mTokens
			}
		}
		if splitTotal := saturateCacheWriteSum(usage.ClaudeCacheCreation5mTokens, usage.ClaudeCacheCreation1hTokens); splitTotal > total {
			total = splitTotal
		}
		if has5m || has1h {
			if headerTotal := saturateCacheWriteSum(v5m, v1h); headerTotal > total {
				total = headerTotal
			}
		}
		if total <= 0 {
			applyCacheWriteSplit(usage, 0, 0)
			return false
		}
		ttl := ""
		if info != nil {
			ttl = info.RequestedCacheWriteTTL
		}
		if ttl == "" {
			ttl = "5m"
		}
		switch ttl {
		case "1h":
			applyCacheWriteSplit(usage, 0, total)
			return true
		case "5m":
			applyCacheWriteSplit(usage, total, 0)
			return true
		}
		return false
	}

	if has5m || has1h {
		applyCacheWriteSplit(usage, v5m, v1h)
		return v5m > 0 || v1h > 0
	}

	if usage.ClaudeCacheCreation5mTokens > 0 || usage.ClaudeCacheCreation1hTokens > 0 || usage.PromptTokensDetails.CacheWrite12hTokens() > 0 {
		return false
	}

	total := usage.PromptTokensDetails.CacheCreationTokensTotal()
	if usage.InputTokensDetails != nil {
		if inputTotal := usage.InputTokensDetails.CacheCreationTokensTotal(); inputTotal > total {
			total = inputTotal
		}
	}
	if total <= 0 {
		return false
	}

	if !isKimiK3Request(info) {
		return false
	}

	ttl := ""
	if info != nil {
		ttl = info.RequestedCacheWriteTTL
	}
	if ttl == "" {
		ttl = "5m"
	}
	switch ttl {
	case "1h":
		applyCacheWriteSplit(usage, 0, total)
		return true
	case "5m":
		applyCacheWriteSplit(usage, total, 0)
		return true
	}
	return false
}

func applyCacheWriteSplit(usage *dto.Usage, tokens5m, tokens1h int) {
	usage.ClaudeCacheCreation5mTokens = tokens5m
	usage.ClaudeCacheCreation1hTokens = tokens1h
	sum := saturateCacheWriteSum(tokens5m, tokens1h)
	if usage.PromptTokensDetails.CacheCreationTokensTotal() < sum {
		if usage.UsageSemantic == "anthropic" {
			usage.PromptTokensDetails.CachedCreationTokens = sum
		} else {
			usage.PromptTokensDetails.CacheWriteTokens = sum
		}
	}
	if usage.InputTokensDetails != nil && usage.InputTokensDetails.CacheCreationTokensTotal() < sum {
		usage.InputTokensDetails.CacheWriteTokens = sum
	}

	if usage.BillingUsage == nil {
		return
	}
	if bu := usage.BillingUsage.OpenAIUsage; bu != nil {
		bu.ClaudeCacheCreation5mTokens = tokens5m
		bu.ClaudeCacheCreation1hTokens = tokens1h
		if bu.PromptTokensDetails.CacheCreationTokensTotal() < sum {
			bu.PromptTokensDetails.CacheWriteTokens = sum
		}
	}
	if cu := usage.BillingUsage.ClaudeUsage; cu != nil {
		cu.ClaudeCacheCreation5mTokens = tokens5m
		cu.ClaudeCacheCreation1hTokens = tokens1h
		if cu.CacheCreation == nil && (tokens5m > 0 || tokens1h > 0) {
			cu.CacheCreation = &dto.ClaudeCacheCreationUsage{}
		}
		if cu.CacheCreation != nil {
			cu.CacheCreation.Ephemeral5mInputTokens = tokens5m
			cu.CacheCreation.Ephemeral1hInputTokens = tokens1h
		}
		if cu.CacheCreationInputTokens < sum {
			cu.CacheCreationInputTokens = sum
		}
	}
}

// SetCacheWriteResponseHeaders populates Msh-Usage-Cache-Write-Tokens-5m / -1h
// on non-streaming responses before headers are flushed to the client, when the
// upstream did not already provide them, or overwrites them when
// cache-ttl-rewrite remapped the client's requested TTL. Scoped to Kimi K3/K3.1.
func SetCacheWriteResponseHeaders(info *RelayInfo, resp *http.Response, usage *dto.Usage) {
	if resp == nil || resp.Header == nil || usage == nil {
		return
	}
	if !isKimiK3Request(info) {
		return
	}
	rewritten := hasCacheTTLRewrite(info)
	// 官方语义：本次请求全部命中、没有新增写入时，对应值为 0。命中场景也要
	// 返回这两个头（值为 0），便于客户端据此区分「命中」与「未启用缓存」。
	// 触发 cache-ttl-rewrite 时强制覆盖上游头，使其与客户端请求的 5m/1h 一致。
	if rewritten || resp.Header.Get(HeaderMshCacheWriteTokens5m) == "" {
		resp.Header.Set(HeaderMshCacheWriteTokens5m, strconv.Itoa(usage.ClaudeCacheCreation5mTokens))
	}
	if rewritten || resp.Header.Get(HeaderMshCacheWriteTokens1h) == "" {
		resp.Header.Set(HeaderMshCacheWriteTokens1h, strconv.Itoa(usage.ClaudeCacheCreation1hTokens))
	}
}

// CopyCacheWriteStreamHeaders forwards upstream Msh-Usage-Cache-Write-Tokens-*
// headers to the client SSE response before headers are flushed, remapping
// 5m/1h when cache-ttl-rewrite rewrote the request. Scoped to Kimi K3/K3.1.
func CopyCacheWriteStreamHeaders(c *gin.Context, info *RelayInfo, resp *http.Response) {
	if c == nil || c.Writer == nil || resp == nil || resp.Header == nil {
		return
	}
	if !isKimiK3Request(info) {
		return
	}
	v5m, has5m := parseMshCacheWriteTokenHeader(resp.Header, HeaderMshCacheWriteTokens5m)
	v1h, has1h := parseMshCacheWriteTokenHeader(resp.Header, HeaderMshCacheWriteTokens1h)
	if !has5m && !has1h {
		return
	}
	if hasCacheTTLRewrite(info) {
		total := saturateCacheWriteSum(v5m, v1h)
		ttl := info.RequestedCacheWriteTTL
		if ttl == "" {
			ttl = "5m"
		}
		if ttl == "1h" {
			v5m, v1h = 0, total
		} else {
			v5m, v1h = total, 0
		}
	}
	c.Writer.Header().Set(HeaderMshCacheWriteTokens5m, strconv.Itoa(v5m))
	c.Writer.Header().Set(HeaderMshCacheWriteTokens1h, strconv.Itoa(v1h))
}

// PatchOpenAIUsageCacheWriteSplit injects claude_cache_creation_5_m_tokens and
// claude_cache_creation_1_h_tokens into an OpenAI-format JSON response body
// when a 5m/1h split was derived from headers or requested TTL.
func PatchOpenAIUsageCacheWriteSplit(body []byte, usage *dto.Usage) []byte {
	return patchOpenAIUsageCacheWriteSplitAtPath(body, "usage", usage, false)
}

// PatchOpenAIResponsesUsageCacheWriteSplit injects cache write split fields and
// ensures input_tokens_details.cache_write_tokens is populated on non-streaming
// OpenAI Responses JSON bodies.
func PatchOpenAIResponsesUsageCacheWriteSplit(body []byte, usage *dto.Usage) []byte {
	return patchOpenAIUsageCacheWriteSplitAtPath(body, "usage", usage, true)
}

// PatchOpenAIResponsesStreamUsageCacheWriteSplit injects cache write split
// fields and input_tokens_details.cache_write_tokens on streaming OpenAI
// Responses terminal events (at response.usage).
func PatchOpenAIResponsesStreamUsageCacheWriteSplit(body []byte, usage *dto.Usage) []byte {
	return patchOpenAIUsageCacheWriteSplitAtPath(body, "response.usage", usage, true)
}

func patchOpenAIUsageCacheWriteSplitAtPath(body []byte, usagePath string, usage *dto.Usage, ensureInputDetails bool) []byte {
	if len(body) == 0 || usage == nil || (usage.ClaudeCacheCreation5mTokens <= 0 && usage.ClaudeCacheCreation1hTokens <= 0) {
		return body
	}
	if !ojson.GetBytes(body, usagePath).Exists() {
		return body
	}
	patched := body
	if usage.ClaudeCacheCreation5mTokens > 0 || ojson.GetBytes(patched, usagePath+".claude_cache_creation_5_m_tokens").Exists() {
		if next, err := ojson.SetBytes(patched, usagePath+".claude_cache_creation_5_m_tokens", usage.ClaudeCacheCreation5mTokens); err == nil {
			patched = next
		}
	}
	if usage.ClaudeCacheCreation1hTokens > 0 || ojson.GetBytes(patched, usagePath+".claude_cache_creation_1_h_tokens").Exists() {
		if next, err := ojson.SetBytes(patched, usagePath+".claude_cache_creation_1_h_tokens", usage.ClaudeCacheCreation1hTokens); err == nil {
			patched = next
		}
	}
	if ensureInputDetails {
		sum := saturateCacheWriteSum(usage.ClaudeCacheCreation5mTokens, usage.ClaudeCacheCreation1hTokens)
		if sum > 0 && ojson.GetBytes(patched, usagePath+".input_tokens_details.cache_write_tokens").Int() < int64(sum) {
			if next, err := ojson.SetBytes(patched, usagePath+".input_tokens_details.cache_write_tokens", sum); err == nil {
				patched = next
			}
		}
	}
	return patched
}

// PatchClaudeUsageCacheWriteSplit injects usage.cache_creation.ephemeral_*
// counts into a Claude Messages JSON response body when a 5m/1h split was
// derived from headers or requested TTL.
func PatchClaudeUsageCacheWriteSplit(body []byte, usage *dto.Usage) []byte {
	return patchClaudeUsageCacheWriteSplitAtPath(body, "usage", usage)
}

// PatchClaudeMessageStartUsageCacheWriteSplit injects
// message.usage.cache_creation.ephemeral_* counts into a Claude streaming
// message_start event payload.
func PatchClaudeMessageStartUsageCacheWriteSplit(body []byte, usage *dto.Usage) []byte {
	return patchClaudeUsageCacheWriteSplitAtPath(body, "message.usage", usage)
}

func patchClaudeUsageCacheWriteSplitAtPath(body []byte, usagePath string, usage *dto.Usage) []byte {
	if len(body) == 0 || usage == nil || (usage.ClaudeCacheCreation5mTokens <= 0 && usage.ClaudeCacheCreation1hTokens <= 0) {
		return body
	}
	if !ojson.GetBytes(body, usagePath).Exists() {
		return body
	}
	patched := body
	if next, err := ojson.SetBytes(patched, usagePath+".cache_creation.ephemeral_5m_input_tokens", usage.ClaudeCacheCreation5mTokens); err == nil {
		patched = next
	}
	if next, err := ojson.SetBytes(patched, usagePath+".cache_creation.ephemeral_1h_input_tokens", usage.ClaudeCacheCreation1hTokens); err == nil {
		patched = next
	}
	sum := saturateCacheWriteSum(usage.ClaudeCacheCreation5mTokens, usage.ClaudeCacheCreation1hTokens)
	if sum > 0 && ojson.GetBytes(patched, usagePath+".cache_creation_input_tokens").Int() < int64(sum) {
		if next, err := ojson.SetBytes(patched, usagePath+".cache_creation_input_tokens", sum); err == nil {
			patched = next
		}
	}
	return patched
}
