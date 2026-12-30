package controller

import (
	"net/http"
	"testing"

	"github.com/QuantumNous/new-api/dto"
	"github.com/QuantumNous/new-api/service"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/stretchr/testify/assert"
)

func TestTaskRetryErrorKeywords(t *testing.T) {
	previous := operation_setting.ChannelSwitchErrorKeywordsToString()
	t.Cleanup(func() { operation_setting.ChannelSwitchErrorKeywordsFromString(previous) })

	decide := func(keywords string, taskErr *dto.TaskError, retries int) service.PolicyDecision {
		operation_setting.ChannelSwitchErrorKeywordsFromString(keywords)
		return decideTaskRetry(newPinRetryContext(), taskErr, retries)
	}

	assert.Equal(t, service.PolicyDecision{Action: "retry", Reason: service.DecisionReasonChannelSwitch, Source: "global"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusBadRequest, Message: "Quota Exhausted for this account"}, 0),
		"a message match switches a video task submission without consuming the retry budget")
	assert.Equal(t, service.PolicyDecision{Action: "retry", Reason: service.DecisionReasonChannelSwitch, Source: "global"},
		decide("rate_limit_exceeded", &dto.TaskError{StatusCode: http.StatusBadRequest, Code: "rate_limit_exceeded"}, 1),
		"an error code match switches channel")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "attempt_budget_exhausted", Source: "global"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusBadRequest, Message: "bad request parameter"}, 0),
		"no keyword match still needs the retry budget")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "task_accepted", Source: "system"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusBadRequest, Message: "quota exhausted", NoRetry: true}, 1),
		"an accepted task never replays")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "system_retry_exclusion", Source: "system"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusGatewayTimeout, Message: "quota exhausted"}, 1),
		"a 504/524 gateway timeout may already have created the task and never switches")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "system_retry_exclusion", Source: "system"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusOK, Message: "quota exhausted"}, 1),
		"a 2xx response never switches")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "local_rejection", Source: "system"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusForbidden, Message: "quota exhausted", LocalError: true}, 1),
		"a local rejection never switches")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "status_not_retryable", Source: "system"},
		decide("quota exhausted", &dto.TaskError{StatusCode: http.StatusBadRequest, Message: "bad request parameter"}, 1),
		"no keyword match keeps the status rules")

	pinnedCtx := newPinRetryContext()
	service.GetChannelConstraints(pinnedCtx).AddPin(dto.ChannelPin{
		ChannelId: 1,
		Source:    dto.PinSourceToken,
		Rank:      dto.PinRankToken,
		RetryMode: dto.PinRetrySingleAttempt,
	})
	operation_setting.ChannelSwitchErrorKeywordsFromString("quota exhausted")
	assert.Equal(t, service.PolicyDecision{Action: "stop", Reason: "pinned_channel", Source: "channel_constraint"},
		decideTaskRetry(pinnedCtx, &dto.TaskError{StatusCode: http.StatusBadRequest, Message: "quota exhausted"}, 1),
		"a pinned channel suppresses the keyword switch")
}
