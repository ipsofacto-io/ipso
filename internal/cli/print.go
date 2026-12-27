package cli

import (
	"fmt"
	"io"
	"regexp"
	"strings"
	"unicode"
)

// Every command prints through this file. A line can hold the name of a checked file, the message of a policy or the
// answer of a server or a model, so it becomes plain text here, and no command has to escape anything itself. Reports,
// SARIF files and JSON for a hook or an MCP client are not printed. Such JSON can repeat the printed lines of a check.

var (
	// jobCommand is the start of a command that a CI runner reads anywhere in a line: ##[ on GitHub Actions, ##vso[ on
	// Azure Pipelines and ##teamcity[ on TeamCity. Azure agents before 5.280.0 also look past invisible characters in
	// it and then drop the line from the log, so characters outside ASCII do not break the match. A runner that is set
	// to Japanese takes full-width characters for the ASCII ones. A match holds no second command.
	jobCommand = regexp.MustCompile(`[#＃][^[:ascii:]＃［]*([#＃])(?:\w|[^[:ascii:]＃［])*[\[［]`)

	// lineCommand is the start of ::name::, which GitHub Actions reads at the start of a line, also after spaces.
	lineCommand = regexp.MustCompile(`^[\t\p{Z}]*[:：]([:：])`)
)

// terminalText makes a text safe to print: it stays on one line, it reads in the order it is written in, and it
// controls neither the terminal nor the CI runner that reads the log. The escapes are those of JSON, so a line of JSON
// still decodes to the same text.
func terminalText(line string) string {
	var text strings.Builder
	for _, r := range line {
		if r != '\t' && unicode.IsControl(r) || unicode.In(r, unicode.Bidi_Control, unicode.Zl, unicode.Zp) {
			text.WriteString(escape(r))
			continue
		}
		text.WriteRune(r)
	}
	return escapeGroup(lineCommand, escapeGroup(jobCommand, text.String()))
}

// escapeGroup escapes the one character that the group of pattern matches.
func escapeGroup(pattern *regexp.Regexp, line string) string {
	var text strings.Builder
	end := 0
	for _, match := range pattern.FindAllStringSubmatchIndex(line, -1) {
		text.WriteString(line[end:match[2]])
		for _, r := range line[match[2]:match[3]] {
			text.WriteString(escape(r))
		}
		end = match[3]
	}
	text.WriteString(line[end:])
	return text.String()
}

func escape(r rune) string { return fmt.Sprintf(`\u%04x`, r) }

// terminalLines is terminalText for a text with lines of its own.
func terminalLines(text string) string {
	lines := strings.Split(text, "\n")
	for i, line := range lines {
		lines[i] = terminalText(line)
	}
	return strings.Join(lines, "\n")
}

// fprintf prints one line. The format ends with the only line break in it.
func fprintf(w io.Writer, format string, args ...any) {
	fprintln(w, strings.TrimSuffix(fmt.Sprintf(format, args...), "\n"))
}

// fprintln prints one line.
func fprintln(w io.Writer, args ...any) {
	line := strings.TrimSuffix(fmt.Sprintln(args...), "\n")
	_, _ = fmt.Fprintln(w, terminalText(line))
}

// fprintText prints a text with lines of its own, such as a usage text, JSON or the text of a decision.
func fprintText(w io.Writer, text string) {
	_, _ = fmt.Fprintln(w, terminalLines(text))
}
