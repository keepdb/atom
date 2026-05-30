package atom

import (
	"testing"
)

func TestCollapse(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "完整配置",
			input:    `{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}`,
			expected: "form-input w-250 bg-slate required",
		},
		{
			name:     "仅类型",
			input:    `{"Type":"select","Width":0,"BgColor":"","IsRequired":false}`,
			expected: "form-select",
		},
		{
			name:     "无类型有宽度和背景色",
			input:    `{"Type":"","Width":500,"BgColor":"blue","IsRequired":false}`,
			expected: "w-500 bg-blue",
		},
		{
			name:     "仅必填",
			input:    `{"Type":"","Width":0,"BgColor":"","IsRequired":true}`,
			expected: "required",
		},
		{
			name:     "乱序键",
			input:    `{"IsRequired":true,"BgColor":"red","Width":100,"Type":"textarea"}`,
			expected: "form-textarea w-100 bg-red required",
		},
		{
			name:     "空 JSON",
			input:    `{}`,
			expected: "",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := Collapse(tt.input)
			if result != tt.expected {
				t.Errorf("Collapse(%q) = %q, want %q", tt.input, result, tt.expected)
			}
		})
	}
}

func TestExpand(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "乱序完整类名",
			input:    "required bg-blue form-select",
			expected: `{"Type":"select","Width":0,"BgColor":"blue","IsRequired":true}`,
		},
		{
			name:     "有序完整类名",
			input:    "form-input w-250 bg-slate required",
			expected: `{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}`,
		},
		{
			name:     "仅类型",
			input:    "form-textarea",
			expected: `{"Type":"textarea","Width":0,"BgColor":"","IsRequired":false}`,
		},
		{
			name:     "含非法标签（容错）",
			input:    "form-textarea invalid-tag w-500 unknown required",
			expected: `{"Type":"textarea","Width":500,"BgColor":"","IsRequired":true}`,
		},
		{
			name:     "空字符串",
			input:    "",
			expected: `{"Type":"","Width":0,"BgColor":"","IsRequired":false}`,
		},
		{
			name:     "仅非法标签",
			input:    "invalid foo bar",
			expected: `{"Type":"","Width":0,"BgColor":"","IsRequired":false}`,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := Expand(tt.input)
			if result != tt.expected {
				t.Errorf("Expand(%q) = %q, want %q", tt.input, result, tt.expected)
			}
		})
	}
}

func TestRoundTrip(t *testing.T) {
	input := `{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}`
	collapsed := Collapse(input)
	expanded := Expand(collapsed)

	// 展开后应得到相同语义的 JSON
	if expanded != input {
		t.Errorf("Round trip failed: %q -> %q -> %q", input, collapsed, expanded)
	}
}

func TestParseJSON(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected FormConfig
	}{
		{
			name:     "标准格式",
			input:    `{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}`,
			expected: FormConfig{Type: "input", Width: 250, BgColor: "slate", IsRequired: true},
		},
		{
			name:     "有空格",
			input:    `{ "Type" : "select" , "Width" : 100 }`,
			expected: FormConfig{Type: "select", Width: 100},
		},
		{
			name:     "空对象",
			input:    `{}`,
			expected: FormConfig{},
		},
		{
			name:     "缺失字段",
			input:    `{"Type":"checkbox"}`,
			expected: FormConfig{Type: "checkbox"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := parseJSON(tt.input)
			if result != tt.expected {
				t.Errorf("parseJSON(%q) = %+v, want %+v", tt.input, result, tt.expected)
			}
		})
	}
}

func TestToJSON(t *testing.T) {
	cfg := FormConfig{Type: "input", Width: 250, BgColor: "slate", IsRequired: true}
	result := toJSON(cfg)
	expected := `{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}`
	if result != expected {
		t.Errorf("toJSON() = %q, want %q", result, expected)
	}
}

func TestStrTools(t *testing.T) {
	if intToStr(0) != "0" {
		t.Error("intToStr(0) failed")
	}
	if intToStr(250) != "250" {
		t.Error("intToStr(250) failed")
	}
	if intToStr(-5) != "-5" {
		t.Error("intToStr(-5) failed")
	}
	if strToInt("250") != 250 {
		t.Error("strToInt('250') failed")
	}
	if strToInt("  100  ") != 100 {
		t.Error("strToInt with spaces failed")
	}
	if strToInt("abc") != 0 {
		t.Error("strToInt('abc') should be 0")
	}
}
