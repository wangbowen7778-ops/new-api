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
				"model":              "wan3.0-video",
				"prompt":             "a cat",
				"duration":           5,
				"resolution":         "720P",
				"mode":               "text_to_video",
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

	t.Run("happywan DashScope edit request converts to Klong /v1/videos", func(t *testing.T) {
		decoded := decodeOfficial(t, map[string]any{
			"model": "happywan-官方满血",
			"input": map[string]any{
				"prompt": "把@视频1中人物外套换成@图1",
				"media": []any{
					map[string]any{"type": "reference_video", "url": "https://cdn.example/src.mp4"},
					map[string]any{"type": "reference_image", "url": "https://cdn.example/coat.png"},
					map[string]any{"type": "reference_audio", "url": "https://cdn.example/bgm.mp3"},
				},
			},
			"parameters": map[string]any{
				"reference_task_type": "edit",
				"resolution":          "720P",
				"ratio":               "adaptive",
				"duration":            -1,
				"audio":               true,
				"prompt_extend":       true,
				"seed":                42,
			},
		})
		assert.Equal(t, "video_edit", decoded["action"])

		reqBody := decoded["requestBody"].(map[string]any)
		descriptor := submit(t, "", "https://api.klong.lat", reqBody)
		assert.Equal(t, "https://api.klong.lat/v1/videos", descriptor["url"])
		headers := descriptor["headers"].(map[string]any)
		assert.NotContains(t, headers, "X-TD-Contract")
		assert.NotContains(t, headers, "X-DashScope-Async")

		body := descriptor["body"].(map[string]any)
		assert.Equal(t, "happywan-官方满血", body["model"])
		assert.Equal(t, "把@视频1中人物外套换成@图1", body["prompt"])
		assert.Equal(t, "edit", body["omni_reference_task_type"])
		assert.Equal(t, "720p", body["resolution"])
		assert.Equal(t, "adaptive", body["aspect_ratio"])
		assert.EqualValues(t, -1, body["seconds"])
		assert.Equal(t, true, body["enable_audio"])
		assert.EqualValues(t, 42, body["seed"])
		assert.NotContains(t, body, "prompt_extend")
		assert.Equal(t, []any{"https://cdn.example/coat.png"}, body["reference_images"])
		assert.Equal(t, []any{"https://cdn.example/src.mp4"}, body["reference_videos"])
		assert.Equal(t, []any{"https://cdn.example/bgm.mp3"}, body["reference_audios"])

		// 自动时长 -1 预扣应按模型最大时长 45 秒计算
		usageVal, err := plugin.Engine.Call(t.Context(), "extractUsage", map[string]any{
			"model":         "happywan-官方满血",
			"upstreamModel": "happywan-官方满血",
			"action":        "video_edit",
			"requestBody":   reqBody,
		})
		require.NoError(t, err)
		usage := roundTrip(t, usageVal)
		assert.Equal(t, "720P", usage["resolution"])
		assert.EqualValues(t, 45, usage["seconds"])
		assert.EqualValues(t, 0, usage["video_ref_seconds"])
	})

	t.Run("happywan-fixed clamps 4s to 5s, rejects 1080P, and bills per clip", func(t *testing.T) {
		decoded := decodeOfficial(t, map[string]any{
			"model": "happywan-fixed",
			"input": map[string]any{
				"prompt": "a scenic drone shot",
				"media": []any{
					map[string]any{"type": "first_frame", "url": "https://cdn.example/first.png"},
					map[string]any{"type": "last_frame", "url": "https://cdn.example/last.png"},
				},
			},
			"parameters": map[string]any{
				"resolution": "480P",
				"duration":   4,
				"ratio":      "16:9",
			},
		})
		reqBody := decoded["requestBody"].(map[string]any)
		descriptor := submit(t, "", "https://api.klong.lat/v1", reqBody)
		assert.Equal(t, "https://api.klong.lat/v1/videos", descriptor["url"])
		body := descriptor["body"].(map[string]any)
		assert.EqualValues(t, 5, body["seconds"])
		assert.Equal(t, "480p", body["resolution"])
		assert.Equal(t, "https://cdn.example/first.png", body["first_frame"])
		assert.Equal(t, "https://cdn.example/last.png", body["last_frame"])

		usageVal, err := plugin.Engine.Call(t.Context(), "extractUsage", map[string]any{
			"model":         "happywan-fixed",
			"upstreamModel": "happywan-fixed",
			"action":        "image_to_video",
			"requestBody":   reqBody,
		})
		require.NoError(t, err)
		usage := roundTrip(t, usageVal)
		assert.Equal(t, "480P", usage["resolution"])
		assert.EqualValues(t, 1, usage["requests"])

		// 1080P 应被拒绝
		_, err = plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":         "happywan-fixed",
			"upstreamModel": "happywan-fixed",
			"baseUrl":       "https://api.klong.lat",
			"apiKey":        "secret",
			"requestBody": map[string]any{
				"model": "happywan-fixed", "prompt": "hi", "resolution": "1080P",
			},
		})
		require.Error(t, err)
		assert.Contains(t, err.Error(), "1080P")
	})

	t.Run("klong rejects file and link media types", func(t *testing.T) {
		decoded := decodeOfficial(t, map[string]any{
			"model": "happywan",
			"input": map[string]any{
				"prompt": "make ad",
				"media":  []any{map[string]any{"type": "file", "url": "https://cdn.example/a.pptx"}},
			},
		})
		_, err := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":         "happywan",
			"upstreamModel": "happywan",
			"baseUrl":       "https://api.klong.lat",
			"apiKey":        "secret",
			"requestBody":   decoded["requestBody"],
		})
		require.Error(t, err)
		assert.Contains(t, err.Error(), "file or link")
	})

	t.Run("klong waits for final ref-video seconds and settles usage", func(t *testing.T) {
		reqBody := map[string]any{
			"model":      "happywan",
			"prompt":     "ref video",
			"duration":   10,
			"resolution": "720P",
			"input": map[string]any{
				"media": []any{map[string]any{"type": "reference_video", "url": "https://cdn.example/ref.mp4"}},
			},
		}
		subVal, err := plugin.Engine.Call(t.Context(), "parseSubmitResponse", map[string]any{
			"model":         "happywan",
			"upstreamModel": "happywan",
			"baseUrl":       "https://api.klong.lat",
			"requestBody":   reqBody,
		}, map[string]any{
			"body": map[string]any{"id": "vid_klong_1", "status": "queued"},
		})
		require.NoError(t, err)
		sub := roundTrip(t, subVal)
		assert.Equal(t, "vid_klong_1", sub["taskId"])
		state := sub["state"]
		require.NotNil(t, state)

		// 上游返回 completed 但 usage.state 仍是 provisional 时应继续轮询
		provVal, err := plugin.Engine.Call(t.Context(), "parseTaskResult", map[string]any{
			"baseUrl": "https://api.klong.lat",
			"taskId":  "vid_klong_1",
			"state":   state,
		}, map[string]any{
			"id":     "vid_klong_1",
			"status": "completed",
			"usage":  map[string]any{"state": "provisional", "seconds": 10},
		})
		require.NoError(t, err)
		prov := roundTrip(t, provVal)
		assert.Equal(t, "IN_PROGRESS", prov["status"])
		assert.Equal(t, "99%", prov["progress"])

		// 上游返回 final usage 后完成并结算参考视频秒数
		finalBody := map[string]any{
			"id":         "vid_klong_1",
			"status":     "completed",
			"resolution": "720p",
			"usage":      map[string]any{"state": "final", "seconds": 10, "reference_video_seconds": 5.4},
		}
		doneVal, err := plugin.Engine.Call(t.Context(), "parseTaskResult", map[string]any{
			"baseUrl": "https://api.klong.lat",
			"taskId":  "vid_klong_1",
			"state":   state,
		}, finalBody)
		require.NoError(t, err)
		done := roundTrip(t, doneVal)
		assert.Equal(t, "SUCCESS", done["status"])

		settleVal, err := plugin.Engine.Call(t.Context(), "extractUsageOnComplete",
			map[string]any{"state": state, "data": finalBody},
			map[string]any{"status": "SUCCESS"},
			finalBody,
		)
		require.NoError(t, err)
		settled := roundTrip(t, settleVal)
		assert.Equal(t, "720P", settled["resolution"])
		assert.EqualValues(t, 10, settled["seconds"])
		assert.EqualValues(t, 5, settled["video_ref_seconds"])
	})

	t.Run("happywan multipart direct upload maps files to dataUrl placeholders", func(t *testing.T) {
		val, err := plugin.Engine.CallPath(t.Context(), "protocols", []string{"openai_video", "decodeRequest"}, map[string]any{
			"model":         "happywan",
			"upstreamModel": "happywan",
			"body": map[string]any{
				"kind": "multipart",
				"fields": map[string]any{
					"model":      []any{"happywan"},
					"prompt":     []any{"local upload"},
					"seconds":    []any{"6"},
					"resolution": []any{"720p"},
				},
				"files": []any{
					map[string]any{
						"field":    "reference_images",
						"ref":      "file_img_1",
						"filename": "scene.png",
						"mimeType": "image/png",
						"size":     1024,
					},
					map[string]any{
						"field":    "reference_videos",
						"ref":      "file_vid_1",
						"filename": "motion.mp4",
						"mimeType": "video/mp4",
						"size":     2048,
					},
				},
			},
		})
		require.NoError(t, err)
		decoded := roundTrip(t, val)
		reqBody := decoded["requestBody"].(map[string]any)
		descriptor := submit(t, "", "https://api.klong.lat", reqBody)
		body := descriptor["body"].(map[string]any)
		imgs := body["reference_images"].([]any)
		require.Len(t, imgs, 1)
		assert.Equal(t, "file_img_1", imgs[0].(map[string]any)["__fileRef"])
		assert.Equal(t, "dataUrl", imgs[0].(map[string]any)["encoding"])
		vids := body["reference_videos"].([]any)
		require.Len(t, vids, 1)
		assert.Equal(t, "file_vid_1", vids[0].(map[string]any)["__fileRef"])
	})
}
