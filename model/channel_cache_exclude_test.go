package model

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/dto"
	"github.com/stretchr/testify/require"
)

// A retry must not draw the channel that just failed, and it must still settle
// on a channel once every candidate has been tried.
func TestGetRandomSatisfiedChannelSkipsExcludedChannels(t *testing.T) {
	common.MemoryCacheEnabled = true
	t.Cleanup(func() { common.MemoryCacheEnabled = false })

	weight := uint(1)
	first := &Channel{Id: 910001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Models: "m", Group: "g", Weight: &weight}
	second := &Channel{Id: 910002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Models: "m", Group: "g", Weight: &weight}

	channelSyncLock.Lock()
	previousGroups := group2model2channels
	previousChannels := channelsIDM
	group2model2channels = map[string]map[string][]int{"g": {"m": {910001, 910002}}}
	channelsIDM = map[int]*Channel{910001: first, 910002: second}
	channelSyncLock.Unlock()
	t.Cleanup(func() {
		channelSyncLock.Lock()
		group2model2channels = previousGroups
		channelsIDM = previousChannels
		channelSyncLock.Unlock()
	})

	exclude := func(ids ...int) []dto.ChannelFilter {
		return []dto.ChannelFilter{{Kind: dto.FilterExcludeChannels, ChannelIDs: ids}}
	}

	for range 20 {
		channel, err := GetRandomSatisfiedChannel("g", "m", 0, exclude(910001))
		require.NoError(t, err)
		require.NotNil(t, channel)
		require.Equal(t, 910002, channel.Id, "the tried channel must not be drawn again")
	}

	for range 20 {
		channel, err := GetRandomSatisfiedChannel("g", "m", 0, exclude(910001, 910002))
		require.NoError(t, err)
		require.NotNil(t, channel, "excluding every candidate falls back to the full list")
	}

	require.Equal(t, 2, RetryChannelCount("g", "m", nil), "every candidate channel counts once")
	require.Equal(t, 0, RetryChannelCount("g", "missing", nil))
}

// A retry with the tried channels excluded keeps taking the highest remaining
// priority tier: the rest of the top tier is used before a lower tier is drawn.
func TestGetRandomSatisfiedChannelExcludeKeepsHighestRemainingTier(t *testing.T) {
	common.MemoryCacheEnabled = true
	t.Cleanup(func() { common.MemoryCacheEnabled = false })

	weight := uint(1)
	high := int64(10)
	low := int64(5)
	topA := &Channel{Id: 910011, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Models: "m", Group: "g", Weight: &weight, Priority: &high}
	topB := &Channel{Id: 910012, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Models: "m", Group: "g", Weight: &weight, Priority: &high}
	bottom := &Channel{Id: 910013, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Models: "m", Group: "g", Weight: &weight, Priority: &low}

	channelSyncLock.Lock()
	previousGroups := group2model2channels
	previousChannels := channelsIDM
	group2model2channels = map[string]map[string][]int{"g": {"m": {910011, 910012, 910013}}}
	channelsIDM = map[int]*Channel{910011: topA, 910012: topB, 910013: bottom}
	channelSyncLock.Unlock()
	t.Cleanup(func() {
		channelSyncLock.Lock()
		group2model2channels = previousGroups
		channelsIDM = previousChannels
		channelSyncLock.Unlock()
	})

	exclude := func(ids ...int) []dto.ChannelFilter {
		return []dto.ChannelFilter{{Kind: dto.FilterExcludeChannels, ChannelIDs: ids}}
	}

	for range 20 {
		channel, err := GetRandomSatisfiedChannel("g", "m", 0, exclude(910011))
		require.NoError(t, err)
		require.NotNil(t, channel)
		require.Equal(t, 910012, channel.Id, "the other channel of the top tier is drawn before a lower tier")
	}

	channel, err := GetRandomSatisfiedChannel("g", "m", 0, exclude(910011, 910012))
	require.NoError(t, err)
	require.NotNil(t, channel)
	require.Equal(t, 910013, channel.Id, "the lower tier is used once the top tier is exhausted")
}
