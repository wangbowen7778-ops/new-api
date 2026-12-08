package plugins_test

import (
	"testing"

	"os"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/pkg/jsplugin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestWan3OfficialStyleNormalization(t *testing.T) {
	raw, err := os.ReadFile("../custom-plugins/aliwan3/plugin.js")
	require.NoError(t, err)
	source := string(raw)
	registry := jsplugin.NewRegistry()
	plugin, err := registry.RegisterFactory(source, jsplugin.Options{Key: "aliwan3"})
	require.NoError(t, err)

	roundTrip := func(t *testing.T, value any) map[string]any {
		t.Helper()
		encoded, marshalErr := common.Marshal(value)
		require.NoError(t, marshalErr)
		var decoded map[string]any
		require.NoError(t, common.Unmarshal(encoded, &decoded))
		return decoded
	}

	decodeOfficial := func(t *testing.T, body map[string]any) map[string]any {
		t.Helper()
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"createWanTask"}, map[string]any{
			"path": "/api/v1/services/aigc/video-generation/video-synthesis",
			"body": map[string]any{"kind": "json", "value": body},
		})
		require.NoError(t, callErr)
		return roundTrip(t, value)
	}

	decodeOpenAI := func(t *testing.T, model string, body map[string]any) map[string]any {
		t.Helper()
		value, callErr := plugin.Engine.CallPath(t.Context(), "protocols", []string{"openai_video", "decodeRequest"}, map[string]any{
			"model": model,
			"body":  map[string]any{"kind": "json", "value": body},
		})
		require.NoError(t, callErr)
		return roundTrip(t, value)
	}

	// submit 走驱动侧构造：上游线协议由渠道配置（other.video_wire）或 Base URL 决定。
	submit := func(t *testing.T, channelOther, baseURL string, body map[string]any) map[string]any {
		t.Helper()
		ctx := map[string]any{
			"model":          body["model"],
			"upstreamModel":  body["model"],
			"baseUrl":        baseURL,
			"apiKey":         "secret",
			"action":         "text_to_video",
			"requestHeaders": map[string]any{"X-TD-Contract": "td.video.v1"},
			"requestBody":    body,
		}
		if channelOther != "" {
			ctx["channelOther"] = channelOther
		}
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", ctx)
		require.NoError(t, callErr)
		return roundTrip(t, value)
	}

	t.Run("official body becomes the TD contract", func(t *testing.T) {
		decoded := decodeOfficial(t, map[string]any{
			"model": "wan3.0-video",
			"input": map[string]any{
				"prompt": "a cat",
				"media":  []any{map[string]any{"type": "first_frame", "url": "https://cdn.example/first.png"}},
			},
			"parameters": map[string]any{
				"resolution":    "720p",
				"duration":      "5",
				"ratio":         "16:9",
				"audio":         false,
				"prompt_extend": true,
				"seed":          "7",
				"watermark":     false,
			},
		})

		request := decoded["requestBody"].(map[string]any)
		assert.Equal(t, "a cat", request["prompt"])
		assert.EqualValues(t, 5, request["duration"])
		assert.Equal(t, "720P", request["resolution"])
		assert.Equal(t, "16:9", request["ratio"])
		assert.Equal(t, "image_to_video", request["mode"])

		parameters := request["parameters"].(map[string]any)
		assert.Equal(t, false, parameters["audio"])
		assert.Equal(t, true, parameters["prompt_extend"])
		assert.EqualValues(t, 7, parameters["seed"])
		assert.Equal(t, false, parameters["watermark"])
		assert.NotContains(t, parameters, "duration")
		assert.NotContains(t, parameters, "resolution")

		media := request["input"].(map[string]any)["media"].([]any)
		require.Len(t, media, 1)
		assert.Equal(t, "first_frame", media[0].(map[string]any)["type"])
	})

	t.Run("prime drops extension parameters on the TD wire", func(t *testing.T) {
		descriptor := submit(t, "", "https://upstream.example.com", map[string]any{
			"model":      "wan3.0-video-prime",
			"prompt":     "a cat",
			"duration":   10,
			"resolution": "1080P",
			"parameters": map[string]any{"audio": true, "seed": 3},
		})
		body := descriptor["body"].(map[string]any)
		assert.Equal(t, map[string]any{}, body["parameters"])
		assert.EqualValues(t, 10, body["duration"])
	})

	t.Run("dashscope channel submits the official body", func(t *testing.T) {
		descriptor := submit(t, `{"video_wire":"dashscope"}`, "https://upstream.example.com", map[string]any{
			"model":      "wan3.0-video",
			"prompt":     "a cat",
			"duration":   5,
			"resolution": "720P",
			"ratio":      "16:9",
			"mode":       "text_to_video",
			"parameters": map[string]any{"audio": false},
		})
		assert.Equal(t, "https://upstream.example.com/api/v1/services/aigc/video-generation/video-synthesis", descriptor["url"])
		headers := descriptor["headers"].(map[string]any)
		assert.Equal(t, "enable", headers["X-DashScope-Async"])
		assert.NotContains(t, headers, "X-TD-Contract")
		body := descriptor["body"].(map[string]any)
		input := body["input"].(map[string]any)
		assert.Equal(t, "a cat", input["prompt"])
		parameters := body["parameters"].(map[string]any)
		assert.EqualValues(t, 5, parameters["duration"])
		assert.Equal(t, "720P", parameters["resolution"])
		assert.Equal(t, "16:9", parameters["ratio"])
		assert.Equal(t, false, parameters["audio"])
		assert.NotContains(t, body, "duration")
		assert.NotContains(t, body, "resolution")
	})

	t.Run("channel config overrides automatic detection", func(t *testing.T) {
		// 任务插件渠道（61）在页面上选了协议后，ctx.config 优先于域名判断。
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":         "wan3.0-video",
			"upstreamModel": "wan3.0-video",
			"baseUrl":       "https://dashscope.aliyuncs.com",
			"apiKey":        "secret",
			"action":        "text_to_video",
			"config":        map[string]any{"upstream_wire": "td"},
			"requestBody": map[string]any{
				"model": "wan3.0-video", "prompt": "a", "duration": 5, "resolution": "480P", "mode": "text_to_video",
			},
		})
		require.NoError(t, callErr)
		descriptor := roundTrip(t, value)
		assert.Equal(t, "https://dashscope.aliyuncs.com/v1/videos", descriptor["url"])
		headers := descriptor["headers"].(map[string]any)
		assert.Equal(t, "td.video.v1", headers["X-TD-Contract"])
	})

	t.Run("query and content follow the upstream wire", func(t *testing.T) {
		tdQuery, callErr := plugin.Engine.Call(t.Context(), "buildQueryRequest", map[string]any{
			"baseUrl": "https://upstream.example.com", "apiKey": "secret", "taskId": "task_up",
		})
		require.NoError(t, callErr)
		assert.Equal(t, "https://upstream.example.com/v1/videos/task_up", roundTrip(t, tdQuery)["url"])

		aliQuery, callErr := plugin.Engine.Call(t.Context(), "buildQueryRequest", map[string]any{
			"baseUrl": "https://upstream.example.com", "apiKey": "secret", "taskId": "task_up",
			"channelOther": `{"video_wire":"dashscope"}`,
		})
		require.NoError(t, callErr)
		assert.Equal(t, "https://upstream.example.com/api/v1/tasks/task_up", roundTrip(t, aliQuery)["url"])

		// 未配置 video_wire 时按 Base URL 自动识别官方协议。
		autoWired, callErr := plugin.Engine.Call(t.Context(), "buildQueryRequest", map[string]any{
			"baseUrl": "https://dashscope.aliyuncs.com", "apiKey": "secret", "taskId": "task_up",
		})
		require.NoError(t, callErr)
		assert.Equal(t, "https://dashscope.aliyuncs.com/api/v1/tasks/task_up", roundTrip(t, autoWired)["url"])

		aliContent, callErr := plugin.Engine.Call(t.Context(), "buildContentRequest", map[string]any{
			"baseUrl":        "https://upstream.example.com",
			"apiKey":         "secret",
			"channelOther":   `{"video_wire":"dashscope"}`,
			"artifactKey":    "video",
			"upstreamTaskId": "task_up",
			"data":           map[string]any{"output": map[string]any{"task_status": "SUCCEEDED", "video_url": "https://oss.example/v.mp4"}},
		})
		require.NoError(t, callErr)
		content := roundTrip(t, aliContent)
		assert.Equal(t, "https://oss.example/v.mp4", content["url"])
		assert.Equal(t, true, content["credentialless"])
	})

	t.Run("official task status maps to a task result", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "parseTaskResult", map[string]any{
			"taskId": "task_up",
		}, map[string]any{
			"output": map[string]any{"task_status": "SUCCEEDED"},
			"usage":  map[string]any{"duration": 5},
		})
		require.NoError(t, callErr)
		assert.Equal(t, "SUCCESS", roundTrip(t, value)["status"])
	})

	t.Run("legacy official media fields become input.media", func(t *testing.T) {
		decoded := decodeOfficial(t, map[string]any{
			"model":      "wan3.0-video",
			"input":      map[string]any{"prompt": "a cat", "img_url": "https://cdn.example/first.png"},
			"parameters": map[string]any{"resolution": "480P"},
		})
		request := decoded["requestBody"].(map[string]any)
		assert.Equal(t, "image_to_video", request["mode"])
		media := request["input"].(map[string]any)["media"].([]any)
		require.Len(t, media, 1)
		assert.Equal(t, "first_frame", media[0].(map[string]any)["type"])
		assert.Equal(t, "https://cdn.example/first.png", media[0].(map[string]any)["url"])
	})

	t.Run("site style stays unchanged", func(t *testing.T) {
		decoded := decodeOpenAI(t, "wan3.0-video", map[string]any{
			"model":      "wan3.0-video",
			"prompt":     "a cat",
			"duration":   5,
			"resolution": "720P",
			"ratio":      "adaptive",
			"mode":       "text_to_video",
		})
		request := decoded["requestBody"].(map[string]any)
		assert.Equal(t, "a cat", request["prompt"])
		assert.EqualValues(t, 5, request["duration"])
		assert.Equal(t, "720P", request["resolution"])
		assert.Equal(t, "adaptive", request["ratio"])
		assert.Equal(t, "text_to_video", request["mode"])
		assert.NotContains(t, request, "parameters")
	})

	t.Run("auto duration survives normalization", func(t *testing.T) {
		decoded := decodeOpenAI(t, "wan3.0-video", map[string]any{
			"model":      "wan3.0-video",
			"prompt":     "a cat",
			"resolution": "720P",
			"parameters": map[string]any{"duration": -1},
		})
		assert.EqualValues(t, -1, decoded["requestBody"].(map[string]any)["duration"])
	})

	t.Run("submit request carries the TD contract header", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":          "wan3.0-video",
			"upstreamModel":  "wan3.0-video",
			"baseUrl":        "https://upstream.example.com",
			"apiKey":         "secret",
			"action":         "text_to_video",
			"requestHeaders": map[string]any{"X-TD-Contract": "td.video.v1"},
			"requestBody": map[string]any{
				"model":      "wan3.0-video",
				"prompt":     "a cat",
				"duration":   5,
				"resolution": "720P",
				"mode":       "text_to_video",
				"_reference_seconds": 3,
			},
		})
		require.NoError(t, callErr)
		descriptor := roundTrip(t, value)
		assert.Equal(t, "https://upstream.example.com/v1/videos", descriptor["url"])
		headers := descriptor["headers"].(map[string]any)
		assert.Equal(t, "td.video.v1", headers["X-TD-Contract"])
		body := descriptor["body"].(map[string]any)
		assert.NotContains(t, body, "_reference_seconds")
		assert.EqualValues(t, 5, body["duration"])
	})

	t.Run("td submit adds the contract header when the client omits it", func(t *testing.T) {
		// 官方 DashScope 客户端不会带 X-TD-Contract，插件必须自己补。
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":          "wan3.0-video",
			"upstreamModel":  "wan3.0-video",
			"baseUrl":        "https://upstream.example.com",
			"apiKey":         "secret",
			"action":         "multi_ref",
			"requestHeaders": map[string]any{"X-DashScope-Async": "enable"},
			"requestBody": map[string]any{
				"model": "wan3.0-video", "prompt": "ad", "duration": 5, "resolution": "480P", "mode": "multi_ref",
			},
		})
		require.NoError(t, callErr)
		headers := roundTrip(t, value)["headers"].(map[string]any)
		assert.Equal(t, "td.video.v1", headers["X-TD-Contract"])
	})

	t.Run("task status renders the DashScope envelope", func(t *testing.T) {
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"wanTaskStatus"}, map[string]any{
			"artifacts": map[string]any{"video": map[string]any{"url": "https://gateway.example/v1/tasks/t1/artifacts/video/content?access=x"}},
		}, map[string]any{
			"task_id":  "task_1",
			"status":   "SUCCESS",
			"progress": "100%",
			"data": map[string]any{
				"usage": map[string]any{"billable_seconds": 5, "input_video_seconds": 0, "output_video_seconds": 5},
			},
		})
		require.NoError(t, callErr)
		rendered := roundTrip(t, value)
		output := rendered["output"].(map[string]any)
		assert.Equal(t, "SUCCEEDED", output["task_status"])
		assert.Equal(t, "https://gateway.example/v1/tasks/t1/artifacts/video/content?access=x", output["video_url"])
		usage := rendered["usage"].(map[string]any)
		assert.EqualValues(t, 5, usage["duration"])
		assert.EqualValues(t, 5, usage["output_video_duration"])
	})
}
