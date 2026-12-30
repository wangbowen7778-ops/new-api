package operation_setting

import "strings"

// AutomaticRetryErrorKeywords are case-insensitive fragments of an upstream
// error code or error text. A relay attempt whose error matches one of them
// switches to another channel in addition to the configured retry status
// codes.
var AutomaticRetryErrorKeywords []string

func AutomaticRetryErrorKeywordsToString() string {
	return strings.Join(AutomaticRetryErrorKeywords, "\n")
}

func AutomaticRetryErrorKeywordsFromString(s string) {
	keywords := make([]string, 0)
	for line := range strings.SplitSeq(s, "\n") {
		line = strings.ToLower(strings.TrimSpace(line))
		if line != "" {
			keywords = append(keywords, line)
		}
	}
	AutomaticRetryErrorKeywords = keywords
}

// ShouldRetryByError reports whether an upstream error code or error text
// matches one of the configured retry keywords. An empty keyword list never
// matches.
func ShouldRetryByError(errorCode, message string) bool {
	if len(AutomaticRetryErrorKeywords) == 0 {
		return false
	}
	code := strings.ToLower(errorCode)
	text := strings.ToLower(message)
	for _, keyword := range AutomaticRetryErrorKeywords {
		if (code != "" && strings.Contains(code, keyword)) || (text != "" && strings.Contains(text, keyword)) {
			return true
		}
	}
	return false
}
