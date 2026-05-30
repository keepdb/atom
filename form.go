package atom

// FormConfig 表单配置结构体
type FormConfig struct {
	Type       string
	Width      int
	BgColor    string
	IsRequired bool
}

// Collapse 将 FormConfig JSON 字符串坍缩为 UnoCSS 风格类名
// 输入: {"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}
// 输出: form-input w-250 bg-slate required
func Collapse(jsonStr string) string {
	cfg := parseJSON(jsonStr)

	var tokens []string
	if cfg.Type != "" {
		tokens = append(tokens, "form-"+cfg.Type)
	}
	if cfg.Width > 0 {
		tokens = append(tokens, "w-"+intToStr(cfg.Width))
	}
	if cfg.BgColor != "" {
		tokens = append(tokens, "bg-"+cfg.BgColor)
	}
	if cfg.IsRequired {
		tokens = append(tokens, "required")
	}

	return joinStr(tokens, " ")
}

// Expand 将 UnoCSS 风格类名字符串展开为 FormConfig JSON
// 输入: required bg-blue form-select
// 输出: {"Type":"select","Width":0,"BgColor":"blue","IsRequired":true}
// 容错: 遇到无法匹配的非法标签跳过并继续处理
func Expand(classStr string) string {
	cfg := FormConfig{}
	tokens := splitStr(classStr, ' ')

	for _, token := range tokens {
		if token == "" {
			continue
		}
		switch {
		case hasPrefix(token, "form-"):
			cfg.Type = subStr(token, 5)
		case hasPrefix(token, "w-"):
			cfg.Width = strToInt(subStr(token, 2))
		case hasPrefix(token, "bg-"):
			cfg.BgColor = subStr(token, 3)
		case token == "required":
			cfg.IsRequired = true
		default:
			// 未知标签，静默跳过（容错）
		}
	}

	return toJSON(cfg)
}

// ---- 手写 JSON 序列化/反序列化（避免 TinyGo encoding/json 兼容性问题） ----

// parseJSON 将 JSON 字符串解析为 FormConfig
// 仅支持: {"Type":"...","Width":...,"BgColor":"...","IsRequired":...}
func parseJSON(s string) FormConfig {
	cfg := FormConfig{}

	// 去除首尾空白
	s = trimStr(s)

	// 快速检查 JSON 结构
	if len(s) < 2 || s[0] != '{' || s[len(s)-1] != '}' {
		return cfg
	}

	// 去除外层大括号
	s = trimStr(s[1 : len(s)-1])

	// 按逗号分割键值对（需处理嵌套问题，这里简单实现）
	pairs := splitJSONPairs(s)

	for _, pair := range pairs {
		colon := indexOf(pair, ':')
		if colon < 0 {
			continue
		}
		key := trimStr(pair[:colon])
		val := trimStr(pair[colon+1:])

		// 去除 key 的引号
		key = unquote(key)

		switch key {
		case "Type":
			cfg.Type = unquote(val)
		case "Width":
			cfg.Width = strToInt(val)
		case "BgColor":
			cfg.BgColor = unquote(val)
		case "IsRequired":
			cfg.IsRequired = parseBool(val)
		}
	}

	return cfg
}

// toJSON 将 FormConfig 序列化为 JSON 字符串
func toJSON(cfg FormConfig) string {
	buf := make([]byte, 0, 128)
	buf = append(buf, '{')
	buf = append(buf, `"Type":`...)
	appendJSONString(&buf, cfg.Type)
	buf = append(buf, ',')
	buf = append(buf, `"Width":`...)
	appendInt(&buf, cfg.Width)
	buf = append(buf, ',')
	buf = append(buf, `"BgColor":`...)
	appendJSONString(&buf, cfg.BgColor)
	buf = append(buf, ',')
	buf = append(buf, `"IsRequired":`...)
	if cfg.IsRequired {
		buf = append(buf, "true"...)
	} else {
		buf = append(buf, "false"...)
	}
	buf = append(buf, '}')
	return string(buf)
}

// ---- 字符串工具函数 ----

func splitStr(s string, sep byte) []string {
	var result []string
	start := 0
	for i := 0; i < len(s); i++ {
		if s[i] == sep {
			if start < i {
				result = append(result, s[start:i])
			}
			start = i + 1
		}
	}
	if start < len(s) {
		result = append(result, s[start:])
	}
	return result
}

func hasPrefix(s, prefix string) bool {
	return len(s) >= len(prefix) && s[:len(prefix)] == prefix
}

func subStr(s string, start int) string {
	if start >= len(s) {
		return ""
	}
	return s[start:]
}

func joinStr(parts []string, sep string) string {
	if len(parts) == 0 {
		return ""
	}
	result := parts[0]
	for i := 1; i < len(parts); i++ {
		result += sep + parts[i]
	}
	return result
}

func trimStr(s string) string {
	start := 0
	end := len(s)
	for start < end && (s[start] == ' ' || s[start] == '\t' || s[start] == '\n' || s[start] == '\r') {
		start++
	}
	for end > start && (s[end-1] == ' ' || s[end-1] == '\t' || s[end-1] == '\n' || s[end-1] == '\r') {
		end--
	}
	return s[start:end]
}

func indexOf(s string, c byte) int {
	for i := 0; i < len(s); i++ {
		if s[i] == c {
			return i
		}
	}
	return -1
}

// intToStr 整数转字符串
func intToStr(n int) string {
	if n == 0 {
		return "0"
	}
	neg := false
	if n < 0 {
		neg = true
		n = -n
	}
	digits := make([]byte, 0, 10)
	for n > 0 {
		digits = append([]byte{byte('0' + n%10)}, digits...)
		n /= 10
	}
	if neg {
		return "-" + string(digits)
	}
	return string(digits)
}

// strToInt 字符串转整数，非法值返回 0
func strToInt(s string) int {
	s = trimStr(s)
	if len(s) == 0 {
		return 0
	}
	neg := false
	i := 0
	if s[0] == '-' {
		neg = true
		i++
	} else if s[0] == '+' {
		i++
	}
	result := 0
	for ; i < len(s); i++ {
		if s[i] < '0' || s[i] > '9' {
			break
		}
		result = result*10 + int(s[i]-'0')
	}
	if neg {
		result = -result
	}
	return result
}

// unquote 去除 JSON 字符串的引号
func unquote(s string) string {
	s = trimStr(s)
	if len(s) >= 2 && s[0] == '"' && s[len(s)-1] == '"' {
		return s[1 : len(s)-1]
	}
	return s
}

// parseBool 解析 JSON 布尔值
func parseBool(s string) bool {
	s = trimStr(s)
	return s == "true"
}

// splitJSONPairs 按逗号分割 JSON 顶层键值对
// 需要注意字符串内部的逗号不应被分割
func splitJSONPairs(s string) []string {
	var result []string
	start := 0
	inString := false

	for i := 0; i < len(s); i++ {
		if s[i] == '"' && (i == 0 || s[i-1] != '\\') {
			inString = !inString
			continue
		}
		if s[i] == ',' && !inString {
			if start < i {
				result = append(result, s[start:i])
			}
			start = i + 1
		}
	}

	if start < len(s) {
		result = append(result, s[start:])
	}
	return result
}

// appendJSONString 将字符串以 JSON 格式追加到 buf（带引号，简单转义）
func appendJSONString(buf *[]byte, s string) {
	*buf = append(*buf, '"')
	for i := 0; i < len(s); i++ {
		switch s[i] {
		case '"':
			*buf = append(*buf, '\\', '"')
		case '\\':
			*buf = append(*buf, '\\', '\\')
		default:
			*buf = append(*buf, s[i])
		}
	}
	*buf = append(*buf, '"')
}

// appendInt 将整数以十进制形式追加到 buf
func appendInt(buf *[]byte, n int) {
	if n == 0 {
		*buf = append(*buf, '0')
		return
	}
	neg := false
	if n < 0 {
		neg = true
		n = -n
	}
	digits := make([]byte, 0, 10)
	for n > 0 {
		digits = append([]byte{byte('0' + n%10)}, digits...)
		n /= 10
	}
	if neg {
		*buf = append(*buf, '-')
	}
	*buf = append(*buf, digits...)
}
