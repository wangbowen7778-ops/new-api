package service

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/relaykit/types"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestPrepareSwitchExcludesUsedChannelsForFixedGroup(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Set("use_channel", []string{"11", "12", "bad"})
	retry := &RetryParam{Ctx: c, TokenGroup: "default", ModelName: "gpt-4o"}

	retry.SetRetry(2)
	retry.PrepareSwitch()
	assert.Equal(t, []int{11, 12}, retry.ExcludeChannelIDs)
	if assert.NotNil(t, retry.TierOverride) {
		assert.Equal(t, 0, *retry.TierOverride, "a remaining switch takes the highest untried tier")
	}
	assert.Equal(t, 0, retry.selectionTier(retry.GetRetry()), "retry index no longer walks past the remaining top tier")
}

func TestPrepareSwitchKeepsAutoGroupNativeOrder(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Set("use_channel", []string{"11"})
	retry := &RetryParam{Ctx: c, TokenGroup: "auto", ModelName: "gpt-4o"}

	retry.PrepareSwitch()
	assert.Empty(t, retry.ExcludeChannelIDs)
	assert.Nil(t, retry.TierOverride)
}

func TestPrepareSwitchWithoutUsedChannelsLeavesParamUntouched(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	retry := &RetryParam{Ctx: c, TokenGroup: "default", ModelName: "gpt-4o"}

	retry.PrepareSwitch()
	assert.Empty(t, retry.ExcludeChannelIDs)
	assert.Nil(t, retry.TierOverride)
}

func TestDecideRelayRetrySwitchesChannelOnErrorKeywords(t *testing.T) {
	previous := operation_setting.ChannelSwitchErrorKeywordsToString()
	t.Cleanup(func() { operation_setting.ChannelSwitchErrorKeywordsFromString(previous) })

	matched := func(message, code string, status int) *types.NewAPIError {
		return types.WithOpenAIError(types.OpenAIError{Message: message, Type: "upstream_error", Code: code}, status)
	}
	decisionFor := func(keywords string, err *types.NewAPIError, retries int) PolicyDecision {
		operation_setting.ChannelSwitchErrorKeywordsFromString(keywords)
		c, _ := gin.CreateTestContext(httptest.NewRecorder())
		return DecideRelayRetry(c, err, retries)
	}

	assert.Equal(t, PolicyDecision{Action: "retry", Reason: DecisionReasonChannelSwitch, Source: "global"},
		decisionFor("rate_limit_exceeded", matched("upstream says slow down", "rate_limit_exceeded", http.StatusBadRequest), 0),
		"an error code match switches channel even with no retry budget")
	assert.Equal(t, PolicyDecision{Action: "retry", Reason: DecisionReasonChannelSwitch, Source: "global"},
		decisionFor("SLOW DOWN", matched("upstream says slow down", "other_code", http.StatusBadRequest), 1),
		"a message match is case insensitive")
	assert.Equal(t, PolicyDecision{Action: "retry", Reason: DecisionReasonChannelSwitch, Source: "global"},
		decisionFor("slow down", matched("upstream says slow down", "other_code", http.StatusGatewayTimeout), 1),
		"the explicit keyword wins over the always-skipped status list")
	assert.Equal(t, PolicyDecision{Action: "stop", Reason: "status_not_retryable", Source: "global"},
		decisionFor("rate_limit_exceeded", matched("upstream says slow down", "other_code", http.StatusBadRequest), 1),
		"no keyword match keeps the status rules")
	assert.Equal(t, PolicyDecision{Action: "stop", Reason: "attempt_budget_exhausted", Source: "global"},
		decisionFor("rate_limit_exceeded", matched("upstream says slow down", "other_code", http.StatusBadRequest), 0),
		"no keyword match still needs the retry budget")
	assert.Equal(t, PolicyDecision{Action: "stop", Reason: "system_retry_exclusion", Source: "system"},
		decisionFor("rate_limit_exceeded", matched("rate_limit_exceeded", "rate_limit_exceeded", http.StatusOK), 1),
		"a 2xx response never switches")
	skipErr := types.NewOpenAIError(errors.New("upstream says slow down"), types.ErrorCodeBadResponseStatusCode, http.StatusBadRequest, types.ErrOptionWithSkipRetry())
	assert.Equal(t, PolicyDecision{Action: "stop", Reason: "non_retryable_error", Source: "system"},
		decisionFor("slow down", skipErr, 1),
		"a non-retryable local error never switches")
}
