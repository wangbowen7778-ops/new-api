package operation_setting

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestAutomaticRetryErrorKeywordsRoundTrip(t *testing.T) {
	previous := AutomaticRetryErrorKeywordsToString()
	t.Cleanup(func() { AutomaticRetryErrorKeywordsFromString(previous) })

	AutomaticRetryErrorKeywordsFromString("  Rate_Limit_Exceeded \r\n\r\n quota exhausted \n  \n")
	assert.Equal(t, []string{"rate_limit_exceeded", "quota exhausted"}, AutomaticRetryErrorKeywords)
	assert.Equal(t, "rate_limit_exceeded\nquota exhausted", AutomaticRetryErrorKeywordsToString())

	AutomaticRetryErrorKeywordsFromString("   \n")
	assert.Empty(t, AutomaticRetryErrorKeywords)
}

func TestShouldRetryByError(t *testing.T) {
	previous := AutomaticRetryErrorKeywordsToString()
	t.Cleanup(func() { AutomaticRetryErrorKeywordsFromString(previous) })

	AutomaticRetryErrorKeywordsFromString("rate_limit_exceeded\nbalance is too low")
	assert.True(t, ShouldRetryByError("rate_limit_exceeded", ""), "an exact error code matches")
	assert.True(t, ShouldRetryByError("", "Upstream: RATE_LIMIT_EXCEEDED, retry later"), "matching is case insensitive")
	assert.True(t, ShouldRetryByError("insufficient_quota", "Your balance is too low for this model"), "message fragments match")
	assert.False(t, ShouldRetryByError("invalid_request", "bad parameter"))
	assert.False(t, ShouldRetryByError("", ""))

	AutomaticRetryErrorKeywordsFromString("")
	assert.False(t, ShouldRetryByError("rate_limit_exceeded", "rate_limit_exceeded"), "no keywords never matches")
}
