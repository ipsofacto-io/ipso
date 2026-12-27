package cli

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"reflect"
	"runtime"
	"slices"
	"strings"
	"testing"
	"time"
	"unicode"

	"github.com/ipsofacto-io/ipso/internal/auth"
	"github.com/ipsofacto-io/ipso/internal/baseline"
	"github.com/ipsofacto-io/ipso/internal/compiler/builtin"
	"github.com/ipsofacto-io/ipso/pkg/mcptools"
)

// foreign stands for text that ipso did not write itself. It has one example of each kind of character that is printed as
// an escape. The golden digests of TestFingerprintsOfForeignTextStay depend on it.
const foreign = "a\nb\r\x1b[31m\u202ec\u2069 ##[debug]d ##vso[task.debug]e"

// foreignShown is how foreign looks on the terminal.
const foreignShown = `a\u000ab\u000d\u001b[31m\u202ec\u2069 #\u0023[debug]d #\u0023vso[task.debug]e`

// plainLines returns the lines a command printed. It fails when one of them holds more than text.
func plainLines(t *testing.T, printed string) []string {
	t.Helper()
	lines := strings.Split(strings.TrimSuffix(printed, "\n"), "\n")
	for _, line := range lines {
		if strings.ContainsFunc(line, func(r rune) bool {
			return r != '\t' && unicode.IsControl(r) || unicode.In(r, unicode.Bidi_Control, unicode.Zl, unicode.Zp)
		}) {
			t.Errorf("a control or direction character in %q", line)
		}
		for _, command := range []string{"##[", "##vso[", "##teamcity["} {
			if strings.Contains(line, command) {
				t.Errorf("%s in %q", command, line)
			}
		}
		if strings.HasPrefix(strings.TrimSpace(line), "::") {
			t.Errorf(":: at the start of %q", line)
		}
	}
	return lines
}

func TestTerminalText(t *testing.T) {
	for _, tc := range []struct{ name, in, want string }{
		{"controls", "a\nb\r\v\f\x00\x1b\x7f\u0085\u009b", `a\u000ab\u000d\u000b\u000c\u0000\u001b\u007f\u0085\u009b`},
		{"direction", "\u061c\u200e\u200f\u202a\u202b\u202c\u202d\u202e", `\u061c\u200e\u200f\u202a\u202b\u202c\u202d\u202e`},
		{"isolates", "\u2066\u2067\u2068\u2069", `\u2066\u2067\u2068\u2069`},
		{"line and paragraph separator", "\u2028\u2029", `\u2028\u2029`},
		{"GitHub Actions", "a ##[error]b ###[debug]", `a #\u0023[error]b ##\u0023[debug]`},
		{"Azure Pipelines", "a ##vso[task.debug]b ##VSO[c]", `a #\u0023vso[task.debug]b #\u0023VSO[c]`},
		{"TeamCity", "##teamcity[message]", `#\u0023teamcity[message]`},
		{"invisible characters", "#\u200b#vso[a] ##v\u00adso[b] ##\u200d[c]", "#\u200b\\u0023vso[a] #\\u0023v\u00adso[b] #\\u0023\u200d[c]"},
		{"full-width job commands", "＃＃[error]a #＃vso［task.debug]b ＃#［c", `＃\uff03[error]a #\uff03vso［task.debug]b ＃\u0023［c`},
		{"job commands in a row", "##ｖ＃＃［error]a ＃＃＃[debug]b ＃＃［＃＃［", `##ｖ＃\uff03［error]a ＃＃\uff03[debug]b ＃\uff03［＃\uff03［`},
		{"line command", "::error::a", `:\u003aerror::a`},
		{"line command after spaces", " \t\u00a0\u3000::error::a", " \t\u00a0\u3000:\\u003aerror::a"},
		{"full-width line commands", "　：：error::a", `　：\uff1aerror::a`},
		{"three colons", ":::a", `:\u003a:a`},
		{"colons in a line", "AWS::S3::Bucket a ::b::", "AWS::S3::Bucket a ::b::"},
		{"number signs", "### Heading ## [1.0](a) #1[b] c # d[0]", "### Heading ## [1.0](a) #1[b] c # d[0]"},
		{"tab", "a\tb", "a\tb"},
		{"other text", "è 漢字：＃1［a］ 🙂 \\ \"<&>\"", "è 漢字：＃1［a］ 🙂 \\ \"<&>\""},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := terminalText(tc.in)
			if got != tc.want {
				t.Errorf("printed %q, want %q", got, tc.want)
			}
			if again := terminalText(got); again != got {
				t.Errorf("a second call changed %q to %q", got, again)
			}
			raw, err := json.Marshal(tc.in)
			if err != nil {
				t.Fatal(err)
			}
			var decoded string
			if err := json.Unmarshal([]byte(terminalText(string(raw))), &decoded); err != nil || decoded != tc.in {
				t.Errorf("JSON decodes to %q (%v), want %q", decoded, err, tc.in)
			}
		})
	}
	if got := terminalText("a\x9bb"); got != "a\ufffdb" {
		t.Errorf("a byte that is not UTF-8 is printed as %q", got)
	}
}

func wantLines(t *testing.T, printed string, want ...string) {
	t.Helper()
	if got := plainLines(t, printed); !slices.Equal(got, want) {
		t.Errorf("printed\n%s\nwant\n%s", strings.Join(got, "\n"), strings.Join(want, "\n"))
	}
}

const namesPolicy = `package ipso

deny contains {"address": change.address, "msg": "the address is not allowed"} if {
	some change in input.resource_changes
	change.address != ""
}

deny contains sprintf("name %s is not allowed", [change.change.after.name]) if {
	some change in input.resource_changes
	change.address == ""
}
`

// foreignRepo is a repository with a policy of its own and a Checkov check, and inputs for both that hold foreign.
func foreignRepo(t *testing.T) string {
	t.Helper()
	root := t.TempDir()
	withDir(t, root)
	writeRepoFile(t, root, "policies/names.rego", namesPolicy)
	writeRepoFile(t, root, "docs/decisions/names.md", compileRecord(idA, "names", "accepted", "blocking", "2026-01-01", "", "  - engine: opa\n    target: terraform-plan\n    ref: policies/names.rego\n"))
	writeRepoFile(t, root, "docs/decisions/port.md", compileRecord(idB, "admin-port", "accepted", "blocking", "2026-01-01", "", "  - engine: checkov\n    ref: CKV_AWS_24\n"))
	volume := func(address, name string) map[string]any {
		return map[string]any{"address": address, "mode": "managed", "type": "aws_ebs_volume", "change": map[string]any{
			"actions": []string{"create"}, "after": map[string]any{"name": name}, "after_unknown": map[string]any{},
		}}
	}
	writeJSONFile(t, root, "plan.json", map[string]any{"format_version": "1.2", "resource_changes": []any{volume(`aws_ebs_volume.data["`+foreign+`"]`, "x"), volume("", foreign)}})
	writeJSONFile(t, root, "results.json", map[string]any{"check_type": "terraform", "results": map[string]any{
		"passed_checks": []any{}, "skipped_checks": []any{}, "parsing_errors": []any{},
		"failed_checks": []any{map[string]any{"check_id": "CKV_AWS_24", "resource": foreign, "file_path": "/" + foreign + ".tf"}},
	}})
	return root
}

func writeJSONFile(t *testing.T, root, rel string, value any) {
	t.Helper()
	raw, err := json.Marshal(value)
	if err != nil {
		t.Fatal(err)
	}
	writeRepoFile(t, root, rel, string(raw))
}

func TestViolationsPrintAsPlainLines(t *testing.T) {
	root := foreignRepo(t)
	mustCompile(t)

	stdout, stderr, code := checkAt(t, "plan", "plan.json")
	if code != 1 || stderr != "" {
		t.Fatalf("plan: exit %d: %s", code, stderr)
	}
	wantLines(t, stdout,
		`names: checks[0] (block): name `+foreignShown+` is not allowed`,
		`names: checks[0] (block): aws_ebs_volume.data["`+foreignShown+`"]: the address is not allowed`,
	)
	plan := readRepoFile(t, root, "plan.json")
	out, failure := callTool[mcptools.EvaluateOutput](t, mcpClient(t, root), "checks.evaluate", map[string]any{"plan": plan})
	if failure != "" {
		t.Fatal(failure)
	}
	if printed := strings.Join(out.Lines, "\n") + "\n"; printed != stdout {
		t.Errorf("the MCP server returned\n%s\nwant\n%s", printed, stdout)
	}

	stdout, stderr, code = checkAt(t, "checkov", "results.json")
	if code != 1 || stderr != "" {
		t.Fatalf("checkov: exit %d: %s", code, stderr)
	}
	wantLines(t, stdout, `admin-port: checks[0] (block): failed CKV_AWS_24 `+foreignShown+` /`+foreignShown+`.tf`)
}

// A baseline that ipso 0.7.0 wrote still covers violations whose printed text looks different now.
func TestFingerprintsOfForeignTextStay(t *testing.T) {
	root := foreignRepo(t)
	writeJSONFile(t, root, baseline.RelPath, map[string]any{
		"baseline_version": 1,
		"salt":             strings.Repeat("ab", 32),
		"checks": []any{
			map[string]any{"decision_id": idA, "check_index": 0, "fingerprints": []string{"818a495593b27b7e746589e7603e4c532b92b7d69d3903518467bb91a237343d", "fba51b9a587294746756767dcef1275eb8d71ddda5952c6a5c48fccbc8acf19c"}},
			map[string]any{"decision_id": idB, "check_index": 0, "fingerprints": []string{"846445e6f432d1762213b018bda91d9d378b8df78d261a9417004596cbc1fc4c"}},
		},
	})
	mustCompile(t)

	for _, tc := range []struct {
		args []string
		want string
	}{
		{[]string{"plan", "plan.json"}, "names: checks[0] (block): waived (baseline: 2)"},
		{[]string{"checkov", "results.json"}, "admin-port: checks[0] (block): waived (baseline: 1)"},
	} {
		stdout, stderr, code := checkAt(t, tc.args...)
		if code != 0 {
			t.Errorf("%s: exit %d: %s", tc.args[0], code, stderr)
		}
		wantLines(t, stdout, tc.want)
	}
}

func TestFileNamesPrintAsPlainLines(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("Windows has no such file names")
	}
	root := t.TempDir()
	withDir(t, root)
	record := compileRecord(idA, "names", "accepted", "blocking", "2026-01-01", "", baselinePlanCheck)
	writeRepoFile(t, root, "docs/decisions/"+foreign+".md", record)
	writeRepoFile(t, root, "::error::x.md", record)
	d := deps{now: func() time.Time { return baselineNow }, registry: builtin.Registry()}

	for _, tc := range []struct {
		args []string
		want string
	}{
		{[]string{"check"}, `docs/decisions/` + foreignShown + `.md: ok`},
		{[]string{"compile"}, `docs/decisions/` + foreignShown + `.md: checks[0] (opa): compiled 2 artifacts`},
		{[]string{"import", "::error::x.md"}, `:\u003aerror::x.md: skipped`},
	} {
		var stdout, stderr strings.Builder
		if code := run(tc.args, &stdout, &stderr, d); code != 0 {
			t.Errorf("%s: exit %d: %s", tc.args[0], code, stderr.String())
		}
		wantLines(t, stdout.String(), tc.want)
	}

	var stdout, stderr strings.Builder
	if code := run([]string{"import", foreign}, &stdout, &stderr, d); code != 1 {
		t.Errorf("import of a missing file: exit %d", code)
	}
	if lines := plainLines(t, stderr.String()); len(lines) != 1 || !strings.Contains(lines[0], foreignShown) {
		t.Errorf("import of a missing file printed %q", lines)
	}
}

// OPA quotes the line of the policy it cannot read.
func TestPolicyErrorsPrintAsPlainLines(t *testing.T) {
	root := foreignRepo(t)
	writeRepoFile(t, root, "policies/names.rego", "package ipso\n\n::error::forged ##vso[task.debug]a\n")
	stdout, _, code := compileAt(t, baselineNow, builtin.Registry())
	if code != 1 {
		t.Fatalf("exit %d", code)
	}
	lines := plainLines(t, stdout)
	if len(lines) != 1 || !strings.HasPrefix(lines[0], "docs/decisions/names.md: checks[0] (opa): rego-parse: ") || !strings.Contains(lines[0], "policies/names.rego:3") {
		t.Errorf("printed %q", lines)
	}
}

func TestExplainPrintsPlainLines(t *testing.T) {
	root := t.TempDir()
	withDir(t, root)
	text := "Use TLS.\n\n### How\n\n\ta tab stays\n  ::error::forged\n" + strings.ReplaceAll(foreign, "\n", "\n\n") + "\n:::note"
	record := ruleRecord("use-tls", foreign, ruleRepoWide, "", text)
	record = strings.Replace(record, "https://example.com/spec", `"https://example.com/##[debug]"`, 1)
	writeRepoFile(t, root, "docs/decisions/tls.md", strings.Replace(record, "\n# "+foreign+"\n", "\n# Use TLS\n", 1))

	var stdout, stderr strings.Builder
	if code := run([]string{"explain", "use-tls"}, &stdout, &stderr, deps{now: time.Now, registry: builtin.Registry()}); code != 0 {
		t.Fatalf("exit %d: %s", code, stderr.String())
	}
	id := strings.TrimPrefix(strings.Split(record, "\n")[2], "id: ")
	wantLines(t, stdout.String(),
		"title: "+foreignShown, "status: accepted", "id: "+id, "path: docs/decisions/tls.md",
		"sources:", `  - spec https://example.com/#\u0023[debug]`, "",
		"Use TLS.", "", "### How", "", "\ta tab stays", `  :\u003aerror::forged`,
		"a", "", strings.TrimPrefix(foreignShown, `a\u000a`), `:\u003a:note`,
	)
}

func TestServerTextPrintsAsPlainLines(t *testing.T) {
	summary := "::error::" + foreign
	freshness := &mcptools.VerdictSummary{SourceKind: foreign, Command: foreign, Result: foreign, EvaluatedAt: foreign, Stale: true, MaxAgeDays: 7, ModelID: foreign, PromptVersion: foreign}
	decision := mcptools.DecisionHealth{
		ID: foreign, Slug: "::error::", Title: foreign, Criticality: foreign,
		Validity:   mcptools.ValidityHealth{State: foreign, Status: foreign, ReviewBy: foreign, SupersededBy: foreign, OpenPremiseReasons: []mcptools.PremiseAlert{{PremiseID: foreign, ReasonCode: foreign}}},
		Compliance: mcptools.ComplianceHealth{State: foreign, Scopes: []mcptools.ScopeCompliance{{Repo: foreign, Env: foreign, State: foreign, LatestChange: freshness, LatestLive: freshness}}},
	}
	verifiability := mcptools.VerifiabilityOutput{
		Classification: foreign, Summary: summary, Suggestions: []string{foreign}, AIGenerated: true, ModelID: foreign, PromptVersion: foreign,
		CandidateChecks: []mcptools.CandidateCheck{{Engine: foreign, Target: foreign, Mode: foreign}}, CandidatePremises: []mcptools.CandidatePremise{},
	}
	proposal := humanProposalResponse{ProposalID: foreign, Status: foreign}
	approved := humanProposalResponse{ProposalID: foreign, Status: foreign, DecisionID: foreign, Slug: foreign}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		answers := map[string]any{
			"/v1/decisions/health":     mcptools.HealthOutput{Decisions: []mcptools.DecisionHealth{decision}},
			"/v1/decisions/one/health": decision,
			"/v1/verifiability":        verifiability,
			"/v1/human-proposals":      proposal,
		}
		answer, ok := answers[r.URL.Path]
		if !ok {
			w.WriteHeader(http.StatusForbidden)
			answer = map[string]string{"title": foreign, "detail": foreign}
		}
		if r.URL.Path == "/v1/human-proposals" {
			var in humanProposalRequest
			if err := json.NewDecoder(r.Body).Decode(&in); err == nil && in.ApproveNow {
				answer = approved
			}
		}
		_ = json.NewEncoder(w).Encode(answer)
	}))
	defer srv.Close()
	store := auth.NewMemoryStore()
	if err := store.Save(srv.URL, "ipsocli_"+strings.Repeat("fake", 8)); err != nil {
		t.Fatal(err)
	}
	call := func(want int, args ...string) (string, string) {
		t.Helper()
		var stdout, stderr strings.Builder
		if code := run(args, &stdout, &stderr, deps{now: time.Now, registry: builtin.Registry(), authStore: store, httpClient: srv.Client()}); code != want {
			t.Fatalf("%s: exit %d, want %d: %s", strings.Join(args, " "), code, want, stderr.String())
		}
		return stdout.String(), stderr.String()
	}

	ai := " [AI-generated: model=" + foreignShown + " prompt=" + foreignShown + "]"
	latest := "=" + foreignShown + " (" + foreignShown + ") [stale>7d]" + ai
	health := []string{
		`:\u003aerror:: (` + foreignShown + ") - " + foreignShown,
		"  validity:   " + foreignShown + " (status=" + foreignShown + ", review_by=" + foreignShown + ", superseded_by=" + foreignShown + ")",
		"    premise " + foreignShown + ": " + foreignShown,
		"  compliance: " + foreignShown,
		"    scope " + foreignShown + " [" + foreignShown + "]: " + foreignShown + " | change" + latest + " | live" + latest,
	}
	analysis := []string{
		"verifiability: " + foreignShown + ai,
		`  :\u003aerror::` + foreignShown,
		"  suggestion: " + foreignShown,
		"  candidate check: engine=" + foreignShown + " target=" + foreignShown + " mode=" + foreignShown,
	}
	draft := []string{"draft", "--title", "t", "--statement", "s"}
	for _, tc := range []struct {
		args []string
		want []string
	}{
		{[]string{"status"}, health},
		{[]string{"status", "one"}, health},
		{append(slices.Clone(draft), "--analyze-only"), analysis},
		{draft, append(slices.Clone(analysis), "created human proposal "+foreignShown+" (status="+foreignShown+")")},
		{append(slices.Clone(draft), "--approve"), append(slices.Clone(analysis), "recorded and approved decision "+foreignShown+" ("+foreignShown+") via proposal "+foreignShown)},
	} {
		stdout, _ := call(0, tc.args...)
		wantLines(t, stdout, tc.want...)
	}

	_, stderr := call(1, "status", "missing")
	wantLines(t, stderr, "HTTP 403 "+foreignShown+": "+foreignShown)

	// JSON is printed too, and it still decodes to the text the server sent.
	stdout, _ := call(0, "status", "--json")
	plainLines(t, stdout)
	var decoded mcptools.HealthOutput
	if err := json.Unmarshal([]byte(stdout), &decoded); err != nil || !reflect.DeepEqual(decoded.Decisions, []mcptools.DecisionHealth{decision}) {
		t.Errorf("status --json changed the text (%v): %s", err, stdout)
	}
	stdout, _ = call(0, append(slices.Clone(draft), "--analyze-only", "--json")...)
	plainLines(t, stdout)
	var analyzed mcptools.VerifiabilityOutput
	if err := json.Unmarshal([]byte(stdout), &analyzed); err != nil || !reflect.DeepEqual(analyzed, verifiability) {
		t.Errorf("draft --json changed the text (%v): %s", err, stdout)
	}
	stdout, _ = call(0, append(slices.Clone(draft), "--json")...)
	plainLines(t, stdout)
	var both struct {
		Proposal      humanProposalResponse        `json:"proposal"`
		Verifiability mcptools.VerifiabilityOutput `json:"verifiability"`
	}
	if err := json.Unmarshal([]byte(stdout), &both); err != nil || !reflect.DeepEqual(both.Verifiability, verifiability) || both.Proposal != proposal {
		t.Errorf("draft --json changed the text (%v): %s", err, stdout)
	}
}

func TestBaselineExportPrintsPlainJSON(t *testing.T) {
	root := t.TempDir()
	withDir(t, root)
	digest := strings.Repeat("ab", 32)
	writeJSONFile(t, root, baseline.RelPath, map[string]any{"baseline_version": 1, "salt": digest, "checks": []any{
		map[string]any{"decision_id": foreign, "check_index": 0, "fingerprints": []string{digest}},
	}})
	stdout, stderr, code := baselineAt(t, "export", foreign)
	if code != 0 {
		t.Fatalf("exit %d: %s", code, stderr)
	}
	plainLines(t, stdout)
	var got baseline.Export
	if err := json.Unmarshal([]byte(stdout), &got); err != nil || got.DecisionID != foreign {
		t.Errorf("the export changed the text (%v): %s", err, stdout)
	}
}

// Text that ipso writes itself keeps its lines.
func TestOwnTextKeepsItsLines(t *testing.T) {
	keepsLines := func(name, printed string) {
		t.Helper()
		if lines := plainLines(t, printed); len(lines) < 2 || strings.Contains(printed, `\u`) {
			t.Errorf("%s printed %q", name, printed)
		}
	}
	for _, args := range [][]string{{}, {"help"}, {"other"}, {"check", "other"}, {"baseline"}, {"bundle"}, {"render"}} {
		var stdout, stderr strings.Builder
		run(args, &stdout, &stderr, deps{now: time.Now, registry: builtin.Registry()})
		keepsLines(strings.Join(args, " "), stdout.String()+stderr.String())
	}

	root := hookFixture(t)
	hookGit(t, root, "init", "-q", ".")
	hookGit(t, root, "add", "-A")
	hookGit(t, root, "commit", "-q", "--no-gpg-sign", "-m", "base")
	writeRuleFile(t, root, "services/payments/main.go", "package payments\nvar x float64\n")
	edit := map[string]any{"command": "create", "path": filepath.Join(root, "services/payments/main.go"), "file_text": "float64"}
	for _, tc := range []struct {
		name, agent string
		event       map[string]any
		args        []string
	}{
		{"kiro tool", "kiro", preTool(root, "fs_write", edit), nil},
		{"kiro stop", "kiro", map[string]any{"hook_event_name": "Stop", "cwd": root}, nil},
		{"kiro session", "kiro", map[string]any{"hook_event_name": "SessionStart", "cwd": root}, nil},
		{"copilot stop", "copilot", map[string]any{"cwd": root, "stop_hook_active": true}, []string{"agentStop"}},
	} {
		_, stdout, stderr := callAgent(t, tc.agent, tc.event, tc.args...)
		keepsLines(tc.name, stdout+stderr)
	}
}
