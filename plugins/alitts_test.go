package plugins_test

import (
	"os"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/pkg/jsplugin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestBailianTTSPlugin(t *testing.T) {
	raw, err := os.ReadFile("../custom-plugins/alitts/plugin-tts.js")
	require.NoError(t, err)
	registry := jsplugin.NewRegistry()
	plugin, err := registry.RegisterFactory(string(raw), jsplugin.Options{Key: "alitts"})
	require.NoError(t, err)

	roundTrip := func(t *testing.T, value any) map[string]any {
		t.Helper()
		encoded, marshalErr := common.Marshal(value)
		require.NoError(t, marshalErr)
		var decoded map[string]any
		require.NoError(t, common.Unmarshal(encoded, &decoded))
		return decoded
	}

	t.Run("official body becomes the upstream request", func(t *testing.T) {
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"createSpeech"}, map[string]any{
			"body": map[string]any{"kind": "json", "value": map[string]any{
				"model": "qwen3-tts-flash",
				"input": map[string]any{"text": "你好，欢迎使用。", "voice": "Cherry", "format": "wav"},
			}},
		})
		require.NoError(t, callErr)
		intent := roundTrip(t, value)
		assert.Equal(t, "qwen3-tts-flash", intent["model"])
		assert.Equal(t, "tts", intent["action"])
		request := intent["requestBody"].(map[string]any)
		input := request["input"].(map[string]any)
		assert.Equal(t, "你好，欢迎使用。", input["text"])
		assert.Equal(t, "Cherry", input["voice"])
		assert.Equal(t, "wav", input["format"])
	})

	t.Run("body passes through untouched", func(t *testing.T) {
		// 严格透传：字段名不改写，text_prompt 原样发给上游，由上游决定是否接受。
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"createSpeech"}, map[string]any{
			"body": map[string]any{"kind": "json", "value": map[string]any{
				"model": "qwen-audio-3.1-tts-plus",
				"input": map[string]any{"text_prompt": "你好", "voice": "longanlingxin_v3.1"},
				"parameters": map[string]any{"speed": 1.0},
			}},
		})
		require.NoError(t, callErr)
		request := roundTrip(t, value)["requestBody"].(map[string]any)
		input := request["input"].(map[string]any)
		assert.Equal(t, "你好", input["text_prompt"])
		assert.NotContains(t, input, "text")
		assert.Equal(t, "longanlingxin_v3.1", input["voice"])
		assert.EqualValues(t, 1.0, request["parameters"].(map[string]any)["speed"])
	})

	t.Run("extra official parameters pass through", func(t *testing.T) {
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"createSpeech"}, map[string]any{
			"body": map[string]any{"kind": "json", "value": map[string]any{
				"model": "qwen-audio-3.1-tts-plus",
				"input": map[string]any{
					"text": "你好", "voice": "longanlingxin_v3.1", "format": "wav",
					"sample_rate": 48000, "channels": 2, "language_type": "Chinese",
				},
				"parameters": map[string]any{"speed": 1.1, "volume": 60},
			}},
		})
		require.NoError(t, callErr)
		request := roundTrip(t, value)["requestBody"].(map[string]any)
		input := request["input"].(map[string]any)
		assert.EqualValues(t, 48000, input["sample_rate"])
		assert.EqualValues(t, 2, input["channels"])
		assert.Equal(t, "Chinese", input["language_type"])
		parameters := request["parameters"].(map[string]any)
		assert.EqualValues(t, 1.1, parameters["speed"])
		assert.EqualValues(t, 60, parameters["volume"])
	})

	t.Run("submit request targets the multimodal endpoint", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"baseUrl":     "https://llm.example.com",
			"apiKey":      "secret",
			"requestBody": map[string]any{"model": "qwen3-tts-flash", "input": map[string]any{"text": "你好", "voice": "Cherry"}},
		})
		require.NoError(t, callErr)
		descriptor := roundTrip(t, value)
		assert.Equal(t, "https://llm.example.com/api/v1/services/aigc/multimodal-generation/generation", descriptor["url"])
		headers := descriptor["headers"].(map[string]any)
		assert.Equal(t, "Bearer secret", headers["Authorization"])
	})

	t.Run("3.1 tts models use the SpeechSynthesizer endpoint", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "buildSubmitRequest", map[string]any{
			"model":         "qwen-audio-3.1-tts-plus",
			"upstreamModel": "qwen-audio-3.1-tts-plus",
			"baseUrl":       "https://llm.example.com",
			"apiKey":        "secret",
			"requestBody":   map[string]any{"model": "qwen-audio-3.1-tts-plus", "input": map[string]any{"text": "你好", "voice": "longanlingxin_v3.1"}},
		})
		require.NoError(t, callErr)
		assert.Equal(t, "https://llm.example.com/api/v1/services/audio/tts/SpeechSynthesizer", roundTrip(t, value)["url"])
	})

	t.Run("synchronous reply completes immediately with characters", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "parseSubmitResponse", map[string]any{
			"requestBody": map[string]any{"model": "qwen3-tts-flash", "input": map[string]any{"text": "你好，abc"}},
		}, map[string]any{
			"statusCode": 200,
			"body": map[string]any{
				"request_id": "req_1",
				"output":     map[string]any{"audio": map[string]any{"url": "https://oss.example/a.wav", "id": "audio_1", "expires_at": 1800000000}},
			},
		})
		require.NoError(t, callErr)
		result := roundTrip(t, value)
		assert.Equal(t, "req_1", result["taskId"])
		immediate := result["immediate"].(map[string]any)
		assert.Equal(t, "SUCCESS", immediate["status"])
		taskData := result["taskData"].(map[string]any)
		// 「你好」两个汉字各 2 字符，「，」与「abc」各 1 → 4 + 1 + 3 = 8
		assert.EqualValues(t, 8, taskData["characters"])
		assert.Equal(t, "https://oss.example/a.wav", taskData["audio"].(map[string]any)["url"])
	})

	t.Run("usage follows the vendor character rule", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "extractUsage", map[string]any{
			"requestBody": map[string]any{"model": "qwen3-tts-flash", "input": map[string]any{"text": "中A文123"}},
		})
		require.NoError(t, callErr)
		// 「中」「文」各 2，「A」「1」「2」「3」各 1 → 8
		assert.EqualValues(t, 8, roundTrip(t, value)["characters"])

		complete, callErr := plugin.Engine.Call(t.Context(), "extractUsageOnComplete", map[string]any{}, map[string]any{}, map[string]any{
			"characters": 8,
		})
		require.NoError(t, callErr)
		assert.EqualValues(t, 8, roundTrip(t, complete)["characters"])
	})

	t.Run("presenter echoes the billed characters", func(t *testing.T) {
		value, callErr := plugin.Engine.CallPath(t.Context(), "native", []string{"speechCreated"}, map[string]any{}, map[string]any{
			"task_id": "tts_1",
			"status":  "SUCCESS",
			"data":    map[string]any{"characters": 19, "audio": map[string]any{"url": "https://oss.example/a.wav"}},
		})
		require.NoError(t, callErr)
		rendered := roundTrip(t, value)
		usage := rendered["usage"].(map[string]any)
		assert.EqualValues(t, 19, usage["characters"])
		assert.Equal(t, "https://oss.example/a.wav", rendered["output"].(map[string]any)["audio"].(map[string]any)["url"])
	})

	t.Run("artifact resolves to the signed audio url", func(t *testing.T) {
		value, callErr := plugin.Engine.Call(t.Context(), "buildContentRequest", map[string]any{
			"artifactKey": "audio",
			"data":        map[string]any{"audio": map[string]any{"url": "https://oss.example/a.wav"}},
		})
		require.NoError(t, callErr)
		descriptor := roundTrip(t, value)
		assert.Equal(t, "https://oss.example/a.wav", descriptor["url"])
		assert.Equal(t, true, descriptor["credentialless"])
	})
}
