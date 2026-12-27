package cli

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os/exec"
	"strings"
	"testing"
	"time"

	"github.com/ipsofacto-io/ipso/internal/auth"
	"github.com/ipsofacto-io/ipso/internal/compiler/builtin"
	"github.com/ipsofacto-io/ipso/pkg/llmcheck"
)

// checkStdin runs ipso check with stdin as its standard input.
func checkStdin(t *testing.T, stdin string, args ...string) (string, string, int) {
	t.Helper()
	var stdout, stderr strings.Builder
	code := run(append([]string{"check"}, args...), &stdout, &stderr, deps{now: func() time.Time { return baselineNow }, registry: builtin.Registry(), stdin: strings.NewReader(stdin)})
	return stdout.String(), stderr.String(), code
}

// stubModel serves the evaluation route. It fails an input that names 0.0.0.0/0.
func stubModel(t *testing.T) {
	t.Helper()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req serverLLMEvalRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			t.Error(err)
		}
		answer := serverLLMEvalResponse{Verdict: "pass", ModelID: "stub", PromptVersion: llmcheck.PromptVersion}
		if strings.Contains(req.RedactedInput, "0.0.0.0/0") {
			answer.Verdict = "fail"
			answer.Findings = []llmcheck.Finding{{Quote: "0.0.0.0/0", Message: "open egress"}}
		}
		if err := json.NewEncoder(w).Encode(answer); err != nil {
			t.Error(err)
		}
	}))
	t.Cleanup(server.Close)
	t.Setenv(auth.EnvServerURL, server.URL)
	t.Setenv(auth.EnvToken, "stub")
}

// One case for each place that reads the input.
func TestCheckReadsStdin(t *testing.T) {
	stubModel(t)
	checkov := func(passed, failed string) string {
		return `{"check_type":"terraform","results":{"passed_checks":[` + passed + `],"failed_checks":[` + failed + `],"skipped_checks":[],"parsing_errors":[]}}`
	}
	const port = `{"check_id":"CKV_AWS_24","resource":"aws_sg.a","file_path":"/main.tf"}`
	adapter := adapterCases[1]
	cases := []struct {
		args    []string
		check   string
		good    string
		bad     string
		finding string
	}{
		{[]string{"plan", "-"}, baselinePlanCheck, strings.Replace(planBody, `"encrypted":false`, `"encrypted":true`, 1), planBody, "aws_ebs_volume.data"},
		{[]string{"ci", "-", "--sha", evidenceSHA}, "  - engine: ci-binding\n    job: unit\n", ciEvidence(evidenceSHA, "unit", "success"), ciEvidence(evidenceSHA, "unit", "failure"), "job conclusion failure"},
		{[]string{"checkov", "-"}, "  - engine: checkov\n    ref: CKV_AWS_24\n", checkov(port, ""), checkov("", port), "aws_sg.a"},
		{[]string{"snyk", "-"}, "  - engine: snyk\n    ref: left-pad\n", findingEvidence("snyk", "success"), findingEvidence("snyk", "success", "left-pad"), "left-pad"},
		{[]string{adapter.command, "-"}, "  - engine: opa\n    target: " + adapter.target + "\n    ref: policies/public.rego\n", adapter.good, adapter.bad, "MESSAGE-MARKER"},
		{[]string{"llm", "-"}, "  - engine: llm\n    target: json-snapshot\n    ref: .ipso/checks/egress.llm.json\n", `{"egress":"deny"}`, `{"egress":"0.0.0.0/0"}`, "open egress"},
	}
	for _, tc := range cases {
		t.Run(tc.args[0], func(t *testing.T) {
			root := t.TempDir()
			withDir(t, root)
			writeRepoFile(t, root, "docs/decisions/piped.md", compileRecord(idA, "piped", "accepted", "blocking", "2026-01-01", "", tc.check))
			writeRepoFile(t, root, "policies/public.rego", denyPublic)
			writeRepoFile(t, root, ".ipso/checks/egress.llm.json", validFirewallLLMSpec)
			mustCompile(t)

			stdout, stderr, code := checkStdin(t, tc.good, tc.args...)
			if code != 0 || !strings.Contains(stdout, "piped: checks[0] (block): pass") {
				t.Errorf("good input: code %d\n%s\n%s", code, stdout, stderr)
			}
			stdout, stderr, code = checkStdin(t, tc.bad, tc.args...)
			if code != 1 || !strings.Contains(stdout, "piped: checks[0] (block): ") || !strings.Contains(stdout, tc.finding) {
				t.Errorf("bad input: code %d\n%s\n%s", code, stdout, stderr)
			}
		})
	}
}

// Every command is held to its own usage line: it takes a dash where the line shows "|->", and nowhere else.
func TestCheckTakesADashWhereUsageShowsOne(t *testing.T) {
	withDir(t, t.TempDir())
	required := map[string][]string{"ci": {"--sha", evidenceSHA}, "archunit": {"--jars", "lib"}}
	for _, line := range strings.Split(checkUsage, "\n") {
		command := strings.Fields(line)[3]
		stdout, stderr, code := checkStdin(t, "{}", append([]string{command, "-"}, required[command]...)...)
		if shown, refused := strings.Contains(line, "|->"), code == 2; shown == refused {
			t.Errorf("ipso check %s -: code %d\n%s\n%s\n%s", command, code, line, stdout, stderr)
		}
	}
}

// One command for each parser that takes a dash.
func TestCheckRefusesFlagsAndASecondInput(t *testing.T) {
	withDir(t, t.TempDir())
	for _, command := range []string{"plan", "pulumi", "llm"} {
		for _, args := range [][]string{{"--bogus"}, {"-x"}, {"--"}, {"-", "--bogus"}, {"-", "-"}, {"-", "a"}, {"a", "-"}} {
			stdout, stderr, code := checkStdin(t, "{}", append([]string{command}, args...)...)
			if code != 2 || stdout != "" || !strings.HasPrefix(stderr, "usage: ipso check "+command+" ") {
				t.Errorf("ipso check %s %q: code %d\n%s\n%s", command, args, code, stdout, stderr)
			}
		}
	}
}

// The tests above inject the reader, so this one runs the real command on a real pipe.
func TestCheckReadsTheProcessStdin(t *testing.T) {
	ipsoOnPath(t)
	planRepo(t, baselinePlanCheck)
	command := exec.Command("ipso", "check", "plan", "-")
	command.Stdin = strings.NewReader(planBody)
	out, err := command.CombinedOutput()
	if code := command.ProcessState.ExitCode(); code != 1 || !strings.Contains(string(out), "aws_ebs_volume.data") {
		t.Fatalf("code %d %v\n%s", code, err, out)
	}
}
