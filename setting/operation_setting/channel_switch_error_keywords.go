package operation_setting

import "strings"

// ChannelSwitchErrorKeywords are case-insensitive fragments of an upstream
// error code or error text. A relay attempt whose error matches one of them
// switches to another channel of the same group, independently of the retry
// budget and the retry status codes.
var ChannelSwitchErrorKeywords []string

func ChannelSwitchErrorKeywordsToString() string {
	return strings.Join(ChannelSwitchErrorKeywords, "\n")
}

func ChannelSwitchErrorKeywordsFromString(s string) {
	keywords := make([]string, 0)
	for line := range strings.SplitSeq(s, "\n") {
		line = strings.ToLower(strings.TrimSpace(line))
		if line != "" {
			keywords = append(keywords, line)
		}
	}
	ChannelSwitchErrorKeywords = keywords
}

// ShouldSwitchChannelByError reports whether an upstream error code or error
// text matches one of the configured channel switch keywords. An empty keyword
// list never matches.
func ShouldSwitchChannelByError(errorCode, message string) bool {
	if len(ChannelSwitchErrorKeywords) == 0 {
		return false
	}
	code := strings.ToLower(errorCode)
	text := strings.ToLower(message)
	for _, keyword := range ChannelSwitchErrorKeywords {
		if (code != "" && strings.Contains(code, keyword)) || (text != "" && strings.Contains(text, keyword)) {
			return true
		}
	}
	return false
}
