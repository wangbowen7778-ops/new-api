package operation_setting

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestChannelSwitchErrorKeywordsRoundTrip(t *testing.T) {
	previous := ChannelSwitchErrorKeywordsToString()
	t.Cleanup(func() { ChannelSwitchErrorKeywordsFromString(previous) })

	ChannelSwitchErrorKeywordsFromString("  Rate_Limit_Exceeded \r\n\r\n quota exhausted \n  \n")
	assert.Equal(t, []string{"rate_limit_exceeded", "quota exhausted"}, ChannelSwitchErrorKeywords)
	assert.Equal(t, "rate_limit_exceeded\nquota exhausted", ChannelSwitchErrorKeywordsToString())

	ChannelSwitchErrorKeywordsFromString("   \n")
	assert.Empty(t, ChannelSwitchErrorKeywords)
}

func TestShouldSwitchChannelByError(t *testing.T) {
	previous := ChannelSwitchErrorKeywordsToString()
	t.Cleanup(func() { ChannelSwitchErrorKeywordsFromString(previous) })

	ChannelSwitchErrorKeywordsFromString("rate_limit_exceeded\nbalance is too low")
	assert.True(t, ShouldSwitchChannelByError("rate_limit_exceeded", ""), "an exact error code matches")
	assert.True(t, ShouldSwitchChannelByError("", "Upstream: RATE_LIMIT_EXCEEDED, retry later"), "matching is case insensitive")
	assert.True(t, ShouldSwitchChannelByError("insufficient_quota", "Your balance is too low for this model"), "message fragments match")
	assert.False(t, ShouldSwitchChannelByError("invalid_request", "bad parameter"))
	assert.False(t, ShouldSwitchChannelByError("", ""))

	ChannelSwitchErrorKeywordsFromString("")
	assert.False(t, ShouldSwitchChannelByError("rate_limit_exceeded", "rate_limit_exceeded"), "no keywords never matches")
}
