package common

import (
	"context"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/QuantumNous/new-api/relaykit/relayconvert"
	"github.com/QuantumNous/new-api/relaykit/relayconvert/convmeta"
	"github.com/QuantumNous/new-api/relaykit/types"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestRelayInfoGetFinalRequestRelayFormatPrefersExplicitFinal(t *testing.T) {
	info := &RelayInfo{
		RelayFormat:             types.RelayFormatOpenAI,
		RequestConversionChain:  []types.RelayFormat{types.RelayFormatOpenAI, types.RelayFormatClaude},
		FinalRequestRelayFormat: types.RelayFormatOpenAIResponses,
	}

	require.Equal(t, types.RelayFormat(types.RelayFormatOpenAIResponses), info.GetFinalRequestRelayFormat())
}

func TestRelayInfoGetFinalRequestRelayFormatFallsBackToConversionChain(t *testing.T) {
	info := &RelayInfo{
		RelayFormat:            types.RelayFormatOpenAI,
		RequestConversionChain: []types.RelayFormat{types.RelayFormatOpenAI, types.RelayFormatClaude},
	}

	require.Equal(t, types.RelayFormat(types.RelayFormatClaude), info.GetFinalRequestRelayFormat())
}

func TestRelayInfoGetFinalRequestRelayFormatFallsBackToRelayFormat(t *testing.T) {
	info := &RelayInfo{
		RelayFormat: types.RelayFormatGemini,
	}

	require.Equal(t, types.RelayFormat(types.RelayFormatGemini), info.GetFinalRequestRelayFormat())
}

func TestRelayInfoGetFinalRequestRelayFormatNilReceiver(t *testing.T) {
	var info *RelayInfo
	require.Equal(t, types.RelayFormat(""), info.GetFinalRequestRelayFormat())
}

func TestRelayInfoMetaTypedNilReceiver(t *testing.T) {
	var info *RelayInfo
	var meta convmeta.Meta = info

	assert.Empty(t, meta.GetOriginModelName())
	assert.Empty(t, meta.GetUpstreamModelName())
	assert.False(t, meta.HasChannelMeta())
	assert.Zero(t, meta.GetChannelID())
	assert.Zero(t, meta.GetChannelType())
	assert.False(t, meta.GetIsStream())
	assert.Empty(t, meta.GetReasoningEffort())
	assert.Nil(t, meta.ReasoningState())
	assert.Zero(t, meta.GetEstimatePromptTokens())
	assert.Zero(t, meta.GetSendResponseCount())

	assert.NotPanics(t, func() {
		meta.SetReasoningEffort("high")
		meta.IncrSendResponseCount()
		meta.AppendRequestConversion(types.RelayFormatClaude)
		meta.SetResponsesToolState(&convmeta.ResponsesToolState{})
	})
	assert.Nil(t, meta.ResponsesToolState())

	firstState := meta.EnsureClaudeConvertInfo()
	secondState := meta.EnsureClaudeConvertInfo()
	require.NotNil(t, firstState)
	require.NotNil(t, secondState)
	assert.Equal(t, convmeta.LastMessageTypeNone, firstState.LastMessagesType)
	assert.NotSame(t, firstState, secondState)

	firstOptions := meta.ConvOptions()
	secondOptions := meta.ConvOptions()
	require.NotNil(t, firstOptions)
	require.NotNil(t, secondOptions)
	assert.NotSame(t, firstOptions, secondOptions)
	assert.NotNil(t, firstOptions.Claude.DefaultMaxTokens)
	assert.NotNil(t, firstOptions.Gemini.SupportsImagine)
	assert.NotNil(t, firstOptions.Gemini.SafetySetting)
	assert.NotNil(t, firstOptions.PreserveThinkingSuffix)
	assert.NotNil(t, firstOptions.PreserveEffortTail)
}

func TestRelayInfoResponsesToolStateRoundTrip(t *testing.T) {
	info := &RelayInfo{}
	state := &convmeta.ResponsesToolState{CustomToolNames: map[string]struct{}{"exec": {}}}

	info.SetResponsesToolState(state)
	assert.Same(t, state, info.ResponsesToolState())
	assert.True(t, convmeta.ResponsesToolStateOf(info).IsCustomTool("exec"))

	info.SetResponsesToolState(nil)
	assert.Nil(t, info.ResponsesToolState())
	assert.False(t, convmeta.ResponsesToolStateOf(info).IsCustomTool("exec"))
}

func TestGenRelayInfoCapturesRequestReasoningEffort(t *testing.T) {
	gin.SetMode(gin.TestMode)
	tests := []struct {
		name        string
		path        string
		relayFormat types.RelayFormat
		request     dto.Request
		expected    string
	}{
		{
			name:        "OpenAI chat top-level effort",
			path:        "/v1/chat/completions",
			relayFormat: types.RelayFormatOpenAI,
			request:     &dto.GeneralOpenAIRequest{Model: "gpt-5.6-sol", ReasoningEffort: " high "},
			expected:    "high",
		},
		{
			name:        "OpenRouter nested chat effort",
			path:        "/v1/chat/completions",
			relayFormat: types.RelayFormatOpenAI,
			request:     &dto.GeneralOpenAIRequest{Model: "anthropic/claude", Reasoning: json.RawMessage(`{"effort":"xhigh"}`)},
			expected:    "xhigh",
		},
		{
			name:        "OpenAI Responses effort",
			path:        "/v1/responses",
			relayFormat: types.RelayFormatOpenAIResponses,
			request:     &dto.OpenAIResponsesRequest{Model: "gpt-5.6-sol", Reasoning: &dto.Reasoning{Effort: "max"}},
			expected:    "max",
		},
		{
			name:        "explicit none is preserved",
			path:        "/v1/responses",
			relayFormat: types.RelayFormatOpenAIResponses,
			request:     &dto.OpenAIResponsesRequest{Model: "gpt-5.6-sol", Reasoning: &dto.Reasoning{Effort: "none"}},
			expected:    "none",
		},
		{
			name:        "non-string nested effort is ignored",
			path:        "/v1/chat/completions",
			relayFormat: types.RelayFormatOpenAI,
			request:     &dto.GeneralOpenAIRequest{Model: "anthropic/claude", Reasoning: json.RawMessage(`{"effort":42}`)},
			expected:    "",
		},
		{
			name:        "Claude output config effort",
			path:        "/v1/messages",
			relayFormat: types.RelayFormatClaude,
			request:     &dto.ClaudeRequest{Model: "claude-opus-4-7", OutputConfig: json.RawMessage(`{"effort":"medium"}`)},
			expected:    "medium",
		},
		{
			name:        "Gemini thinking level",
			path:        "/v1beta/models/gemini-3-pro:generateContent",
			relayFormat: types.RelayFormatGemini,
			request: &dto.GeminiChatRequest{GenerationConfig: dto.GeminiChatGenerationConfig{
				ThinkingConfig: &dto.GeminiThinkingConfig{ThinkingLevel: "low"},
			}},
			expected: "low",
		},
		{
			name:        "Gemini uppercase enum thinking level is canonicalized",
			path:        "/v1beta/models/gemini-3.7-flash:generateContent",
			relayFormat: types.RelayFormatGemini,
			request: &dto.GeminiChatRequest{GenerationConfig: dto.GeminiChatGenerationConfig{
				ThinkingConfig: &dto.GeminiThinkingConfig{ThinkingLevel: " MEDIUM "},
			}},
			expected: "medium",
		},
		{
			name:        "Gemini unknown thinking level is recorded as sent",
			path:        "/v1beta/models/gemini-3.7-flash:generateContent",
			relayFormat: types.RelayFormatGemini,
			request: &dto.GeminiChatRequest{GenerationConfig: dto.GeminiChatGenerationConfig{
				ThinkingConfig: &dto.GeminiThinkingConfig{ThinkingLevel: "ULTRA"},
			}},
			expected: "ULTRA",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
			ctx.Request = httptest.NewRequest("POST", tt.path, nil)

			info, err := GenRelayInfo(ctx, tt.relayFormat, tt.request, nil)
			require.NoError(t, err)
			assert.Equal(t, tt.expected, info.ReasoningEffort)
		})
	}
}

func TestGenRelayInfoKeepsOriginAndLeavesBillingUnset(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
	ctx.Request = httptest.NewRequest("POST", "/v1/chat/completions", nil)
	const model = "qwen3.8-max@thinking:on@temperature:0.2"
	ctx.Set("original_model", model)

	info, err := GenRelayInfo(ctx, types.RelayFormatOpenAI, &dto.GeneralOpenAIRequest{Model: model}, nil)
	require.NoError(t, err)
	assert.Equal(t, model, info.OriginModelName)
	assert.Empty(t, info.BillingModelName)
	assert.Equal(t, model, info.GetBillingModelName())
}

func TestInitChannelMetaRestoresRequestReasoningEffortForRetry(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
	ctx.Request = httptest.NewRequest("POST", "/v1/responses", nil)
	request := &dto.OpenAIResponsesRequest{
		Model:     "gpt-5.6-sol",
		Reasoning: &dto.Reasoning{Effort: "max"},
	}
	info, err := GenRelayInfo(ctx, types.RelayFormatOpenAIResponses, request, nil)
	require.NoError(t, err)

	info.SetReasoningEffort("high")
	info.InitChannelMeta(ctx)
	assert.Equal(t, "max", info.ReasoningEffort)

	info.SetReasoningEffort("low")
	info.InitChannelMeta(ctx)
	assert.Equal(t, "max", info.ReasoningEffort)
}

func TestInitChannelMetaAppliesAdvancedCustomRoutePassThrough(t *testing.T) {
	gin.SetMode(gin.TestMode)
	advancedCustom := &dto.AdvancedCustomConfig{
		Routes: []dto.AdvancedCustomRoute{
			{
				IncomingPath:           "/v1/chat/completions",
				UpstreamPath:           "/v1/chat/completions",
				Models:                 []string{"native-model"},
				PassThroughBodyEnabled: true,
			},
			{
				IncomingPath: "/v1/chat/completions",
				UpstreamPath: "/v1/messages",
				Converter:    relayconvert.ConverterOpenAIChatToClaudeMessages,
			},
		},
	}
	require.NoError(t, advancedCustom.Validate())

	tests := []struct {
		name            string
		channelType     int
		channelSetting  dto.ChannelSettings
		model           string
		wantPassThrough bool
		wantEffort      string
	}{
		{
			name:            "matched route enables pass-through and drops reasoning effort",
			channelType:     constant.ChannelTypeAdvancedCustom,
			model:           "native-model",
			wantPassThrough: true,
			wantEffort:      "",
		},
		{
			name:            "fallback converter route keeps conversion",
			channelType:     constant.ChannelTypeAdvancedCustom,
			model:           "other-model",
			wantPassThrough: false,
			wantEffort:      "high",
		},
		{
			name:            "channel-level pass-through still applies to converter route",
			channelType:     constant.ChannelTypeAdvancedCustom,
			channelSetting:  dto.ChannelSettings{PassThroughBodyEnabled: true},
			model:           "other-model",
			wantPassThrough: true,
			wantEffort:      "",
		},
		{
			name:            "route flag is ignored for other channel types",
			channelType:     constant.ChannelTypeOpenAI,
			model:           "native-model",
			wantPassThrough: false,
			wantEffort:      "high",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
			ctx.Request = httptest.NewRequest("POST", "/v1/chat/completions", nil)
			ctx.Set("original_model", tt.model)
			common.SetContextKey(ctx, constant.ContextKeyChannelType, tt.channelType)
			common.SetContextKey(ctx, constant.ContextKeyChannelSetting, tt.channelSetting)
			common.SetContextKey(ctx, constant.ContextKeyChannelOtherSetting, dto.ChannelOtherSettings{AdvancedCustom: advancedCustom})

			info, err := GenRelayInfo(ctx, types.RelayFormatOpenAI, &dto.GeneralOpenAIRequest{Model: tt.model, ReasoningEffort: "high"}, nil)
			require.NoError(t, err)

			info.InitChannelMeta(ctx)

			assert.Equal(t, tt.wantPassThrough, info.ChannelSetting.PassThroughBodyEnabled)
			assert.Equal(t, tt.wantEffort, info.ReasoningEffort)
		})
	}
}

func TestInitChannelMetaResetsPerAttemptStreamStateAndPreservesRequestState(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx, _ := gin.CreateTestContext(httptest.NewRecorder())
	ctx.Request = httptest.NewRequest("POST", "/v1/chat/completions", nil)

	info, err := GenRelayInfo(ctx, types.RelayFormatOpenAI, &dto.GeneralOpenAIRequest{Model: "gpt-test"}, nil)
	require.NoError(t, err)

	claudeState := relayconvert.NewClaudeToChatStreamState()
	_, err = claudeState.ConvertChunk(&dto.ClaudeResponse{
		Type:  "content_block_start",
		Index: ptr(7),
		ContentBlock: &dto.ClaudeMediaMessage{
			Type: "tool_use",
			Id:   "toolu_1",
			Name: "lookup",
		},
	})
	require.NoError(t, err)
	_, err = claudeState.ConvertChunk(&dto.ClaudeResponse{
		Type:  "content_block_delta",
		Index: ptr(7),
		Delta: &dto.ClaudeMediaMessage{
			Type:        "input_json_delta",
			PartialJson: ptr(`{"q":"x"}`),
		},
	})
	require.NoError(t, err)

	geminiState, err := relayconvert.NewResponseStreamState(types.RelayFormatOpenAI, types.RelayFormatGemini, relayconvert.ResponseStreamOptions{
		ID:    "chatcmpl_1",
		Model: "gpt-test",
	})
	require.NoError(t, err)

	info.SendResponseCount = 3
	info.ClaudeToChatStreamState = claudeState
	info.ChatToGeminiStreamState = geminiState
	info.LastError = types.NewError(assert.AnError, types.ErrorCodeBadResponseBody)
	info.StreamStatus = NewStreamStatus()
	info.StreamStatus.RecordError("attempt 1 soft error")
	info.RecordConversionDiagnostics(context.Background(), []types.ConversionDiagnostic{{
		Code:     "test.loss",
		Message:  "attempt 1 conversion loss",
		Severity: types.ConversionDiagnosticWarning,
		From:     types.RelayFormatClaude,
		To:       types.RelayFormatOpenAI,
	}})

	info.InitChannelMeta(ctx)

	assert.Zero(t, info.SendResponseCount)
	assert.Nil(t, info.ClaudeToChatStreamState)
	assert.Nil(t, info.ChatToGeminiStreamState)

	require.NotNil(t, info.StreamStatus)
	assert.True(t, info.StreamStatus.HasErrors())
	assert.Equal(t, 1, info.StreamStatus.TotalErrorCount())
	diagnostics := info.ConversionDiagnostics()
	require.Len(t, diagnostics, 1)
	assert.Equal(t, "test.loss", diagnostics[0].Code)
	require.NotNil(t, info.LastError)

	freshClaude := relayconvert.NewClaudeToChatStreamState()
	_, err = freshClaude.ConvertChunk(&dto.ClaudeResponse{
		Type:  "content_block_delta",
		Index: ptr(7),
		Delta: &dto.ClaudeMediaMessage{
			Type:        "input_json_delta",
			PartialJson: ptr(`{"q":"x"}`),
		},
	})
	require.Error(t, err)
	assert.Contains(t, err.Error(), "unknown content block index")

	info.IncrSendResponseCount()
	responses := relayconvert.StreamResponseOpenAI2Claude(&dto.ChatCompletionsStreamResponse{
		Id:    "chatcmpl_retry",
		Model: "gpt-test",
		Choices: []dto.ChatCompletionsStreamResponseChoice{{
			Delta: dto.ChatCompletionsStreamResponseChoiceDelta{Content: ptr("hello")},
		}},
	}, info)
	require.NotEmpty(t, responses)
	assert.Equal(t, "message_start", responses[0].Type)
}

func ptr[T any](value T) *T {
	return &value
}

func TestCacheWriteHeaderUsageAndEmission(t *testing.T) {
	t.Run("extracts requested TTL from OpenAI, Responses, and Claude requests", func(t *testing.T) {
		assert.Equal(t, "1h", ExtractRequestedCacheWriteTTL(&dto.GeneralOpenAIRequest{
			PromptCacheOptions: json.RawMessage(`{"mode":"implicit","ttl":"1h"}`),
		}))
		assert.Equal(t, "5m", ExtractRequestedCacheWriteTTL(&dto.OpenAIResponsesRequest{
			PromptCacheRetention: json.RawMessage(`"5m"`),
		}))
		assert.Equal(t, "1h", ExtractRequestedCacheWriteTTL(&dto.ClaudeRequest{
			CacheControl: json.RawMessage(`{"type":"ephemeral","ttl":"1h"}`),
		}))
		assert.Equal(t, "", ExtractRequestedCacheWriteTTL(&dto.GeneralOpenAIRequest{
			PromptCacheOptions: json.RawMessage(`{"ttl":"30m"}`),
		}))
	})

	t.Run("parses upstream Msh-Usage headers and saturates oversized values", func(t *testing.T) {
		resp := &http.Response{Header: http.Header{
			HeaderMshCacheWriteTokens5m: []string{"1200"},
			HeaderMshCacheWriteTokens1h: []string{"9999999999999"},
		}}
		usage := &dto.Usage{PromptTokens: 2000}
		usage.BillingUsage = dto.NewOpenAIChatBillingUsage(&dto.Usage{PromptTokens: 2000})
		ApplyCacheWriteHeaderUsage(&RelayInfo{OriginModelName: "kimi-k3.1-pro"}, resp, usage)

		assert.Equal(t, 1200, usage.ClaudeCacheCreation5mTokens)
		assert.Equal(t, math.MaxInt32, usage.ClaudeCacheCreation1hTokens)
		assert.Equal(t, math.MaxInt32, usage.PromptTokensDetails.CacheWriteTokens)
		assert.Equal(t, 1200, usage.BillingUsage.OpenAIUsage.ClaudeCacheCreation5mTokens)
		assert.Equal(t, math.MaxInt32, usage.BillingUsage.OpenAIUsage.ClaudeCacheCreation1hTokens)
	})

	t.Run("maps aggregate cache_write_tokens by requested TTL and emits response headers", func(t *testing.T) {
		resp := &http.Response{Header: http.Header{}}
		info := &RelayInfo{OriginModelName: "kimi-k3.1-pro", RequestedCacheWriteTTL: "1h"}
		usage := &dto.Usage{
			PromptTokens:        1351,
			PromptTokensDetails: dto.InputTokenDetails{CacheWriteTokens: 1344},
		}
		ApplyCacheWriteHeaderUsage(info, resp, usage)
		SetCacheWriteResponseHeaders(info, resp, usage)

		assert.Equal(t, 0, usage.ClaudeCacheCreation5mTokens)
		assert.Equal(t, 1344, usage.ClaudeCacheCreation1hTokens)
		assert.Equal(t, "1344", resp.Header.Get(HeaderMshCacheWriteTokens1h))
		assert.Equal(t, "0", resp.Header.Get(HeaderMshCacheWriteTokens5m))
	})

	t.Run("defaults Kimi aggregate cache_write_tokens to 5m when TTL omitted", func(t *testing.T) {
		resp := &http.Response{Header: http.Header{}}
		info := &RelayInfo{OriginModelName: "kimi-k3.1-pro"}
		usage := &dto.Usage{
			PromptTokens:        1351,
			PromptTokensDetails: dto.InputTokenDetails{CacheWriteTokens: 1344},
		}
		ApplyCacheWriteHeaderUsage(info, resp, usage)
		SetCacheWriteResponseHeaders(info, resp, usage)

		assert.Equal(t, 1344, usage.ClaudeCacheCreation5mTokens)
		assert.Equal(t, "1344", resp.Header.Get(HeaderMshCacheWriteTokens5m))
	})

	t.Run("does not emit Msh headers on unrelated OpenAI models", func(t *testing.T) {
		resp := &http.Response{Header: http.Header{}}
		info := &RelayInfo{OriginModelName: "gpt-4o"}
		usage := &dto.Usage{
			PromptTokens:        1000,
			PromptTokensDetails: dto.InputTokenDetails{CacheWriteTokens: 500},
		}
		ApplyCacheWriteHeaderUsage(info, resp, usage)
		SetCacheWriteResponseHeaders(info, resp, usage)

		assert.Equal(t, 0, usage.ClaudeCacheCreation5mTokens)
		assert.Empty(t, resp.Header.Get(HeaderMshCacheWriteTokens5m))
	})

	t.Run("patches OpenAI and Claude response body usage with 5m/1h splits", func(t *testing.T) {
		usage := &dto.Usage{ClaudeCacheCreation5mTokens: 344, ClaudeCacheCreation1hTokens: 1000}

		oaiBody := PatchOpenAIUsageCacheWriteSplit([]byte(`{"id":"c1","usage":{"prompt_tokens":1351,"prompt_tokens_details":{"cache_write_tokens":1344}}}`), usage)
		var oaiDecoded map[string]any
		require.NoError(t, json.Unmarshal(oaiBody, &oaiDecoded))
		oaiUsage := oaiDecoded["usage"].(map[string]any)
		assert.Equal(t, float64(344), oaiUsage["claude_cache_creation_5_m_tokens"])
		assert.Equal(t, float64(1000), oaiUsage["claude_cache_creation_1_h_tokens"])

		claudeBody := PatchClaudeUsageCacheWriteSplit([]byte(`{"id":"m1","usage":{"input_tokens":7,"output_tokens":16,"cache_creation_input_tokens":1344}}`), usage)
		var claudeDecoded map[string]any
		require.NoError(t, json.Unmarshal(claudeBody, &claudeDecoded))
		claudeUsage := claudeDecoded["usage"].(map[string]any)
		cc := claudeUsage["cache_creation"].(map[string]any)
		assert.Equal(t, float64(344), cc["ephemeral_5m_input_tokens"])
		assert.Equal(t, float64(1000), cc["ephemeral_1h_input_tokens"])
	})

	t.Run("remaps upstream 5m headers and bodies back to requested 1h or 5m after cache-ttl-rewrite", func(t *testing.T) {
		rewriteRecord := []RequestPluginRecord{{
			Plugin:  "cache-ttl-rewrite",
			Stage:   "outbound",
			Changes: []RequestPluginChange{{Op: "replace", Path: "cache_control.ttl", Value: json.RawMessage(`"30m"`)}},
		}}

		// 1h requested -> rewritten to 30m -> upstream reports 5m=1344, 1h=0 in both headers and body
		resp1h := &http.Response{Header: http.Header{
			HeaderMshCacheWriteTokens5m: []string{"1344"},
			HeaderMshCacheWriteTokens1h: []string{"0"},
		}}
		info1h := &RelayInfo{
			OriginModelName:        "kimi-k3.1-pro",
			RequestedCacheWriteTTL: "1h",
			RequestPluginRecord:    rewriteRecord,
		}
		claudeUsageDTO := &dto.ClaudeUsage{
			InputTokens:              7,
			OutputTokens:             16,
			CacheCreationInputTokens: 1344,
			CacheCreation: &dto.ClaudeCacheCreationUsage{
				Ephemeral5mInputTokens: 1344,
				Ephemeral1hInputTokens: 0,
			},
		}
		usage1h := &dto.Usage{
			PromptTokens:                7,
			CompletionTokens:            16,
			UsageSemantic:               "anthropic",
			PromptTokensDetails:         dto.InputTokenDetails{CachedCreationTokens: 1344},
			ClaudeCacheCreation5mTokens: 1344,
			ClaudeCacheCreation1hTokens: 0,
			BillingUsage:                dto.NewClaudeMessagesBillingUsage(claudeUsageDTO),
		}

		applied := ApplyCacheWriteHeaderUsage(info1h, resp1h, usage1h)
		SetCacheWriteResponseHeaders(info1h, resp1h, usage1h)

		assert.True(t, applied)
		assert.Equal(t, 0, usage1h.ClaudeCacheCreation5mTokens)
		assert.Equal(t, 1344, usage1h.ClaudeCacheCreation1hTokens)
		assert.Equal(t, 0, usage1h.BillingUsage.ClaudeUsage.CacheCreation.Ephemeral5mInputTokens)
		assert.Equal(t, 1344, usage1h.BillingUsage.ClaudeUsage.CacheCreation.Ephemeral1hInputTokens)
		assert.Equal(t, "0", resp1h.Header.Get(HeaderMshCacheWriteTokens5m))
		assert.Equal(t, "1344", resp1h.Header.Get(HeaderMshCacheWriteTokens1h))

		// Claude body: stale 5m must be zeroed and 1h populated
		patchedClaude := PatchClaudeUsageCacheWriteSplit(
			[]byte(`{"id":"m1","usage":{"input_tokens":7,"output_tokens":16,"cache_creation_input_tokens":1344,"cache_creation":{"ephemeral_5m_input_tokens":1344,"ephemeral_1h_input_tokens":0}}}`),
			usage1h,
		)
		var decodedClaude map[string]any
		require.NoError(t, json.Unmarshal(patchedClaude, &decodedClaude))
		cc := decodedClaude["usage"].(map[string]any)["cache_creation"].(map[string]any)
		assert.Equal(t, float64(0), cc["ephemeral_5m_input_tokens"])
		assert.Equal(t, float64(1344), cc["ephemeral_1h_input_tokens"])

		// Claude streaming message_start: stale 5m must be zeroed and 1h populated
		patchedStart := PatchClaudeMessageStartUsageCacheWriteSplit(
			[]byte(`{"type":"message_start","message":{"usage":{"input_tokens":7,"cache_creation_input_tokens":1344,"cache_creation":{"ephemeral_5m_input_tokens":1344,"ephemeral_1h_input_tokens":0}}}}`),
			usage1h,
		)
		var decodedStart map[string]any
		require.NoError(t, json.Unmarshal(patchedStart, &decodedStart))
		startCC := decodedStart["message"].(map[string]any)["usage"].(map[string]any)["cache_creation"].(map[string]any)
		assert.Equal(t, float64(0), startCC["ephemeral_5m_input_tokens"])
		assert.Equal(t, float64(1344), startCC["ephemeral_1h_input_tokens"])

		// OpenAI body: stale 5m must be zeroed and 1h populated
		patchedOpenAI := PatchOpenAIUsageCacheWriteSplit(
			[]byte(`{"id":"c1","usage":{"prompt_tokens":1351,"claude_cache_creation_5_m_tokens":1344,"prompt_tokens_details":{"cache_write_tokens":1344}}}`),
			usage1h,
		)
		var decodedOpenAI map[string]any
		require.NoError(t, json.Unmarshal(patchedOpenAI, &decodedOpenAI))
		oaiUsage := decodedOpenAI["usage"].(map[string]any)
		assert.Equal(t, float64(0), oaiUsage["claude_cache_creation_5_m_tokens"])
		assert.Equal(t, float64(1344), oaiUsage["claude_cache_creation_1_h_tokens"])

		// 5m requested -> rewritten to 30m -> upstream reports aggregate cache_write_tokens
		resp5m := &http.Response{Header: http.Header{
			HeaderMshCacheWriteTokens5m: []string{"0"},
			HeaderMshCacheWriteTokens1h: []string{"0"},
		}}
		info5m := &RelayInfo{
			OriginModelName:        "kimi-k3.1-pro",
			RequestedCacheWriteTTL: "5m",
			RequestPluginRecord:    rewriteRecord,
		}
		usage5m := &dto.Usage{
			PromptTokens:        1351,
			PromptTokensDetails: dto.InputTokenDetails{CacheWriteTokens: 1344},
		}
		assert.True(t, ApplyCacheWriteHeaderUsage(info5m, resp5m, usage5m))
		SetCacheWriteResponseHeaders(info5m, resp5m, usage5m)
		assert.Equal(t, 1344, usage5m.ClaudeCacheCreation5mTokens)
		assert.Equal(t, 0, usage5m.ClaudeCacheCreation1hTokens)
		assert.Equal(t, "1344", resp5m.Header.Get(HeaderMshCacheWriteTokens5m))
		assert.Equal(t, "0", resp5m.Header.Get(HeaderMshCacheWriteTokens1h))

		// Responses non-streaming and streaming body patching
		patchedRespNonStream := PatchOpenAIResponsesUsageCacheWriteSplit(
			[]byte(`{"id":"resp_1","usage":{"input_tokens":1351,"input_tokens_details":{"cached_tokens":0},"claude_cache_creation_5_m_tokens":1344}}`),
			usage1h,
		)
		var decodedRespNonStream map[string]any
		require.NoError(t, json.Unmarshal(patchedRespNonStream, &decodedRespNonStream))
		respUsage := decodedRespNonStream["usage"].(map[string]any)
		assert.Equal(t, float64(0), respUsage["claude_cache_creation_5_m_tokens"])
		assert.Equal(t, float64(1344), respUsage["claude_cache_creation_1_h_tokens"])
		assert.Equal(t, float64(1344), respUsage["input_tokens_details"].(map[string]any)["cache_write_tokens"])

		patchedRespStream := PatchOpenAIResponsesStreamUsageCacheWriteSplit(
			[]byte(`{"type":"response.completed","response":{"id":"resp_1","usage":{"input_tokens":1351,"input_tokens_details":{"cached_tokens":0}}}}`),
			usage1h,
		)
		var decodedRespStream map[string]any
		require.NoError(t, json.Unmarshal(patchedRespStream, &decodedRespStream))
		streamUsage := decodedRespStream["response"].(map[string]any)["usage"].(map[string]any)
		assert.Equal(t, float64(1344), streamUsage["claude_cache_creation_1_h_tokens"])
		assert.Equal(t, float64(1344), streamUsage["input_tokens_details"].(map[string]any)["cache_write_tokens"])

		// Streaming SSE headers copied & remapped only for Kimi K3/K3.1
		wK3 := httptest.NewRecorder()
		cK3, _ := gin.CreateTestContext(wK3)
		CopyCacheWriteStreamHeaders(cK3, info1h, &http.Response{Header: http.Header{
			HeaderMshCacheWriteTokens5m: []string{"1344"},
			HeaderMshCacheWriteTokens1h: []string{"0"},
		}})
		assert.Equal(t, "0", wK3.Header().Get(HeaderMshCacheWriteTokens5m))
		assert.Equal(t, "1344", wK3.Header().Get(HeaderMshCacheWriteTokens1h))

		// Non-Kimi-K3 models (e.g. kimi-k2.5, gpt-4o) must not be affected
		for _, otherModel := range []string{"kimi-k2.5", "gpt-4o", "claude-sonnet-4-5"} {
			otherInfo := &RelayInfo{
				OriginModelName:        otherModel,
				RequestedCacheWriteTTL: "1h",
				RequestPluginRecord:    rewriteRecord,
			}
			otherResp := &http.Response{Header: http.Header{}}
			otherUsage := &dto.Usage{
				PromptTokens:        1000,
				PromptTokensDetails: dto.InputTokenDetails{CacheWriteTokens: 500},
			}
			assert.False(t, ApplyCacheWriteHeaderUsage(otherInfo, otherResp, otherUsage), otherModel)
			SetCacheWriteResponseHeaders(otherInfo, otherResp, otherUsage)
			assert.Empty(t, otherResp.Header.Get(HeaderMshCacheWriteTokens5m), otherModel)
			assert.Empty(t, otherResp.Header.Get(HeaderMshCacheWriteTokens1h), otherModel)

			wOther := httptest.NewRecorder()
			cOther, _ := gin.CreateTestContext(wOther)
			CopyCacheWriteStreamHeaders(cOther, otherInfo, &http.Response{Header: http.Header{
				HeaderMshCacheWriteTokens5m: []string{"500"},
				HeaderMshCacheWriteTokens1h: []string{"0"},
			}})
			assert.Empty(t, wOther.Header().Get(HeaderMshCacheWriteTokens5m), otherModel)
		}
	})
}
