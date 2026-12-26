package cli

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/ipsofacto-io/ipso/internal/auth"
	"github.com/ipsofacto-io/ipso/internal/compiler"
	"github.com/ipsofacto-io/ipso/internal/compiler/builtin"
	"github.com/ipsofacto-io/ipso/pkg/llmcheck"
	"github.com/ipsofacto-io/ipso/pkg/mcptools"
)

const firewallEDR = `---
edr: 1
id: 01M87K0A1B2C3D4E5F6G7H8J9K
slug: prod-firewall-deny-default-egress
title: Production firewall policies deny default internet egress
status: verified
owner: team:netsec
scope:
  - org: acme
    env: [prod]
valid_from: 2026-11-01
valid_to: null
review_by: 2027-05-01
supersedes: []
criticality: blocking
checks:
  - engine: llm
    target: json-snapshot
    ref: .ipso/checks/firewall-egress.llm.json
    mode: block
    max_age_days: 7
waivers: []
sources:
  - type: pr
    url: https://github.com/acme/network-infra/pull/142
tags: [security, firewall]
---

# Production firewall policies deny default internet egress

## Context

Unrestricted egress widens blast radius.

## Decision

Production firewall policies MUST deny default 0.0.0.0/0 egress.

## Alternatives considered

- Default allow.

## Consequences

Explicit allowlists required.

## Verification

Evaluated with engine: llm over firewall policy JSON snapshots.
`

const validFirewallLLMSpec = `{
  "version": 1,
  "target": "json-snapshot",
  "rubric": "Production firewall policies must deny default 0.0.0.0/0 egress.",
  "fixtures": [
    {"id": "deny-default", "expect": "allow", "input": "{\"default_egress\":\"deny\"}"},
    {"id": "open-egress", "expect": "deny", "input": "{\"default_egress\":\"0.0.0.0/0 allow\"}"}
  ]
}
`

func TestLLMCheckCompileEvaluateRedactionAndQuoteGate(t *testing.T) {
	now := time.Date(2026, 11, 24, 15, 0, 0, 0, time.UTC)
	dir := t.TempDir()
	t.Chdir(dir)

	var out, errOut bytes.Buffer
	if code := run([]string{"init"}, &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()}); code != 0 {
		t.Fatalf("init failed (%d): %s", code, errOut.String())
	}
	if err := os.MkdirAll(filepath.Join(dir, "docs/decisions"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dir, ".ipso/checks"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "docs/decisions/firewall.md"), []byte(firewallEDR), 0o644); err != nil {
		t.Fatal(err)
	}

	// Missing deny fixture must fail ipso compile when mode is block.
	incompleteSpec := `{"version":1,"target":"json-snapshot","rubric":"Deny 0.0.0.0/0 egress.","fixtures":[{"id":"ok","expect":"allow","input":"{\"default_egress\":\"deny\"}"}]}`
	if err := os.WriteFile(filepath.Join(dir, ".ipso/checks/firewall-egress.llm.json"), []byte(incompleteSpec), 0o644); err != nil {
		t.Fatal(err)
	}
	out.Reset()
	errOut.Reset()
	if code := run([]string{"compile"}, &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()}); code == 0 || !strings.Contains(out.String()+errOut.String(), llmcheck.CodeFixturesRequired) {
		t.Fatalf("expected %s on compile, got code=%d stdout=%s stderr=%s", llmcheck.CodeFixturesRequired, code, out.String(), errOut.String())
	}

	// Valid allow + deny fixtures compile cleanly and preserve max_age_days=7.
	if err := os.WriteFile(filepath.Join(dir, ".ipso/checks/firewall-egress.llm.json"), []byte(validFirewallLLMSpec), 0o644); err != nil {
		t.Fatal(err)
	}
	out.Reset()
	errOut.Reset()
	if code := run([]string{"compile"}, &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()}); code != 0 {
		t.Fatalf("compile failed (%d): %s", code, errOut.String())
	}
	build, err := compiler.LoadBuild(dir)
	if err != nil {
		t.Fatalf("LoadBuild: %v", err)
	}
	if len(build.Entries) != 1 || build.Entries[0].MaxAgeDays != 7 {
		t.Fatalf("entries = %+v, want max_age_days=7", build.Entries)
	}

	snapshotPath := filepath.Join(dir, "snapshot.json")
	syntheticCredential := strings.Repeat("testonly", 2)
	rawSnapshot := `{"contact":"ops@acme.io","api_` + `key":"` + syntheticCredential + `","rule":"egress-all","cidr":"0.0.0.0/0","action":"allow"}`
	if err := os.WriteFile(snapshotPath, []byte(rawSnapshot), 0o600); err != nil {
		t.Fatal(err)
	}

	mode := "grounded-fail"
	var seenInput string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/v1/llm/evaluate":
			var req serverLLMEvalRequest
			if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
				t.Fatal(err)
			}
			seenInput = req.RedactedInput
			w.Header().Set("Content-Type", "application/json")
			if mode == "ungrounded" {
				_ = json.NewEncoder(w).Encode(serverLLMEvalResponse{
					Verdict:       "fail",
					Findings:      []llmcheck.Finding{{Quote: "paraphrased quote not in input", Message: "Open egress."}},
					ModelID:       "mistral-large-eu-2026",
					PromptVersion: llmcheck.PromptVersion,
				})
				return
			}
			_ = json.NewEncoder(w).Encode(serverLLMEvalResponse{
				Verdict:       "fail",
				Findings:      []llmcheck.Finding{{Quote: `"cidr":"0.0.0.0/0","action":"allow"`, Message: "Default internet egress is enabled."}},
				ModelID:       "mistral-large-eu-2026",
				PromptVersion: llmcheck.PromptVersion,
			})
		case "/v1/decisions/health":
			w.Header().Set("Content-Type", "application/json")
			_ = json.NewEncoder(w).Encode(mcptools.HealthOutput{
				Decisions: []mcptools.DecisionHealth{{
					ID:          "01M87K0A1B2C3D4E5F6G7H8J9K",
					Slug:        "prod-firewall-deny-default-egress",
					Title:       "Production firewall policies deny default internet egress",
					Criticality: "blocking",
					Validity:    mcptools.ValidityHealth{State: "valid", Status: "verified", ReviewBy: "2027-05-01", OpenPremiseReasons: []mcptools.PremiseAlert{}},
					Compliance: mcptools.ComplianceHealth{
						State: "violated",
						Scopes: []mcptools.ScopeCompliance{{
							Env:   "prod",
							State: "violated",
							LatestLive: &mcptools.VerdictSummary{
								SourceKind:    "live",
								Command:       "llm",
								Result:        "fail",
								Violations:    1,
								EvaluatedAt:   "2026-11-24T15:00:00Z",
								MaxAgeDays:    7,
								ModelID:       "mistral-large-eu-2026",
								PromptVersion: llmcheck.PromptVersion,
							},
						}},
					},
				}},
			})
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()

	store := auth.NewMemoryStore()
	_ = store.Save(srv.URL, "ipsocli_abcdefghijklmnopqrstuvwxyz123456")
	d := deps{
		now:        func() time.Time { return now },
		registry:   builtin.Registry(),
		authStore:  store,
		httpClient: srv.Client(),
	}

	reportPath := filepath.Join(dir, "report.json")
	sarifPath := filepath.Join(dir, "results.sarif")
	out.Reset()
	errOut.Reset()
	code := run([]string{"check", "llm", snapshotPath, "--env", "prod", "--live", "--report", reportPath, "--sarif", sarifPath}, &out, &errOut, d)
	if code != 1 {
		t.Fatalf("expected blocking fail exit 1, got %d (stderr=%s)", code, errOut.String())
	}
	if strings.Contains(seenInput, "ops@acme.io") || strings.Contains(seenInput, syntheticCredential) {
		t.Fatalf("local redaction leaked secrets: %s", seenInput)
	}
	if !strings.Contains(out.String(), "[AI-generated]") {
		t.Fatalf("expected AI-generated disclosure in stdout: %s", out.String())
	}
	rawReport, err := os.ReadFile(reportPath)
	if err != nil {
		t.Fatal(err)
	}
	var parsedReport compiler.LLMReport
	if err := json.Unmarshal(rawReport, &parsedReport); err != nil {
		t.Fatal(err)
	}
	if !parsedReport.Live || len(parsedReport.Verdicts) != 1 || parsedReport.Verdicts[0].Result != "fail" || parsedReport.Verdicts[0].ModelID != "mistral-large-eu-2026" {
		t.Fatalf("report = %+v", parsedReport)
	}

	// Ungrounded quote from server must fail closed as "error".
	mode = "ungrounded"
	out.Reset()
	errOut.Reset()
	code = run([]string{"check", "llm", snapshotPath, "--env", "prod", "--report", reportPath}, &out, &errOut, d)
	if code != 1 {
		t.Fatalf("expected error exit 1 on ungrounded quote, got %d", code)
	}
	rawReport, _ = os.ReadFile(reportPath)
	_ = json.Unmarshal(rawReport, &parsedReport)
	if parsedReport.Verdicts[0].Result != "error" {
		t.Fatalf("verdict = %+v, want error on ungrounded quote", parsedReport.Verdicts[0])
	}

	// ipso status --query firewall prints both validity and compliance with AI-generated label.
	out.Reset()
	errOut.Reset()
	if code := run([]string{"status", "--query", "firewall"}, &out, &errOut, d); code != 0 {
		t.Fatalf("status failed (%d): %s", code, errOut.String())
	}
	if !strings.Contains(out.String(), "validity:   valid") || !strings.Contains(out.String(), "compliance: violated") || !strings.Contains(out.String(), "[AI-generated: model=mistral-large-eu-2026") {
		t.Fatalf("unexpected status output:\n%s", out.String())
	}
}

func TestDeliverLLMCheck(t *testing.T) {
	now := time.Date(2026, 11, 24, 15, 0, 0, 0, time.UTC)
	dir := t.TempDir()
	t.Chdir(dir)

	var out, errOut bytes.Buffer
	_ = run([]string{"init"}, &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()})
	_ = os.MkdirAll(filepath.Join(dir, "docs/decisions"), 0o755)
	unverified := strings.Replace(firewallEDR, "status: verified", "status: accepted", 1)
	unverified = strings.Replace(unverified, "checks:\n  - engine: llm\n    target: json-snapshot\n    ref: .ipso/checks/firewall-egress.llm.json\n    mode: block\n    max_age_days: 7", "checks: []", 1)
	if err := os.WriteFile(filepath.Join(dir, "docs/decisions/firewall.md"), []byte(unverified), 0o644); err != nil {
		t.Fatal(err)
	}

	specDigest := llmcheck.SHA256Hex([]byte(validFirewallLLMSpec))
	edrID := "01M87K0A1B2C3D4E5F6G7H8J9K"
	payload, _ := json.Marshal(map[string]any{
		"accepted_checks": []map[string]any{{
			"id":               "11111111-2222-3333-4444-555555555555",
			"decision_id":      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
			"edr_id":           edrID,
			"decision_version": 1,
			"version_in_force": 1,
			"engine":           "llm",
			"target":           "json-snapshot",
			"max_age_days":     14,
			"llm_spec":         validFirewallLLMSpec,
			"llm_spec_sha256":  specDigest,
		}},
	})
	out.Reset()
	errOut.Reset()
	code := deliverCmd(dir, []string{"-"}, bytes.NewReader(payload), &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()})
	if code != 0 {
		t.Fatalf("deliverCmd failed (%d): %s", code, errOut.String())
	}
	if _, err := os.Stat(filepath.Join(dir, ".ipso/checks/11111111-2222-3333-4444-555555555555.llm.json")); err != nil {
		t.Fatalf("delivered .llm.json missing: %v", err)
	}
	out.Reset()
	errOut.Reset()
	if code := run([]string{"compile"}, &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()}); code != 0 {
		t.Fatalf("compile after deliver failed (%d): %s", code, errOut.String())
	}

	// Delivering mode: block on a warning decision without a deny fixture must be refused.
	warnEDR := strings.Replace(unverified, "criticality: blocking", "criticality: warning", 1)
	if err := os.WriteFile(filepath.Join(dir, "docs/decisions/firewall.md"), []byte(warnEDR), 0o644); err != nil {
		t.Fatal(err)
	}
	noDenySpec := `{"version":1,"target":"json-snapshot","rubric":"Deny 0.0.0.0/0 egress.","fixtures":[{"id":"ok","expect":"allow","input":"{\"default_egress\":\"deny\"}"}]}`
	badPayload, _ := json.Marshal(map[string]any{
		"accepted_checks": []map[string]any{{
			"id":               "22222222-2222-3333-4444-555555555555",
			"decision_id":      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
			"edr_id":           edrID,
			"decision_version": 1,
			"version_in_force": 1,
			"engine":           "llm",
			"target":           "json-snapshot",
			"mode":             "block",
			"llm_spec":         noDenySpec,
			"llm_spec_sha256":  llmcheck.SHA256Hex([]byte(noDenySpec)),
		}},
	})
	out.Reset()
	errOut.Reset()
	if code := deliverCmd(dir, []string{"-"}, bytes.NewReader(badPayload), &out, &errOut, deps{now: func() time.Time { return now }, registry: builtin.Registry()}); code == 0 {
		t.Fatal("expected deliverCmd to refuse mode: block llm check without deny fixture on warning decision")
	}
}

func TestResolveBYOLLMEndpointAndRedirectRefusal(t *testing.T) {
	if got := resolveBYOLLMEndpoint("https://api.openai.com/v1"); got != "https://api.openai.com/v1/chat/completions" {
		t.Fatalf("got %q", got)
	}
	if got := resolveBYOLLMEndpoint("http://127.0.0.1:11434"); got != "http://127.0.0.1:11434/v1/chat/completions" {
		t.Fatalf("got %q", got)
	}
	if got := resolveBYOLLMEndpoint("https://llm.acme.io/openai/chat/completions"); got != "https://llm.acme.io/openai/chat/completions" {
		t.Fatalf("got %q", got)
	}

	redirectSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, "http://127.0.0.1:9/v1/chat/completions", http.StatusFound)
	}))
	defer redirectSrv.Close()

	spec := llmcheck.Spec{Version: 1, Target: "json-snapshot", Rubric: "No public egress."}
	if _, _, _, err := evaluateBYOLLM(t.Context(), redirectSrv.Client(), redirectSrv.URL+"/v1", "local-model", "fw", spec, `{}`); err == nil {
		t.Fatal("expected BYOLLM redirect to be refused")
	}
	for _, blockedURL := range []string{
		"https://169.254.169.254/v1",
		"https://10.0.0.5/v1",
		"https://192.168.1.10/v1",
		"https://[fd00::1]/v1",
	} {
		if _, _, _, err := evaluateBYOLLM(t.Context(), nil, blockedURL, "m", "fw", spec, `{}`); err == nil {
			t.Fatalf("expected private or metadata BYOLLM URL %s to be refused", blockedURL)
		}
	}
}

func TestBYOLLMIgnoresTheProxy(t *testing.T) {
	proxy := http.ProxyURL(&url.URL{Scheme: "http", Host: "127.0.0.1:9"})
	client, err := byollmHTTPClient(&http.Client{Transport: &http.Transport{Proxy: proxy}}, false)
	if err != nil {
		t.Fatal(err)
	}
	req, err := http.NewRequestWithContext(t.Context(), http.MethodPost, "https://localhost/v1/chat/completions", nil)
	if err != nil {
		t.Fatal(err)
	}
	resp, err := client.Do(req)
	if err == nil {
		_ = resp.Body.Close()
		t.Fatal("expected a loopback address to be refused")
	}
	if !strings.Contains(err.Error(), "BYOLLM host localhost") {
		t.Fatalf("the address of the proxy was checked instead of the one of the endpoint: %v", err)
	}
}

// compileFirewallCheck compiles the firewall decision with spec in a new repository and enters it.
func compileFirewallCheck(t *testing.T, spec string, d deps) {
	t.Helper()
	t.Chdir(t.TempDir())
	var out, errOut bytes.Buffer
	if code := run([]string{"init"}, &out, &errOut, d); code != 0 {
		t.Fatalf("init failed (%d): %s", code, errOut.String())
	}
	for path, text := range map[string]string{
		"docs/decisions/firewall.md":            firewallEDR,
		".ipso/checks/firewall-egress.llm.json": spec,
	} {
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	if code := run([]string{"compile"}, &out, &errOut, d); code != 0 {
		t.Fatalf("compile failed (%d): %s", code, errOut.String())
	}
}

// chatCompletion is an OpenAI-compatible answer from model with content as its message.
func chatCompletion(t *testing.T, model, content string) []byte {
	t.Helper()
	raw, err := json.Marshal(map[string]any{
		"model":   model,
		"choices": []map[string]any{{"message": map[string]string{"role": "assistant", "content": content}}},
	})
	if err != nil {
		t.Fatal(err)
	}
	return raw
}

func TestLLMCheckRedactsInputAndExamples(t *testing.T) {
	d := deps{now: func() time.Time { return time.Date(2026, 11, 24, 15, 0, 0, 0, time.UTC) }, registry: builtin.Registry()}
	fake := strings.Repeat("fake", 6)
	compileFirewallCheck(t, strings.Replace(validFirewallLLMSpec, `{\"default_egress\":\"deny\"}`, `TOKEN=`+fake+`-example`, 1), d)
	if err := os.WriteFile("snapshot.json", []byte("DB_PASSWORD="+fake+"-input\n"), 0o600); err != nil {
		t.Fatal(err)
	}

	var sent string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, err := io.ReadAll(r.Body)
		if err != nil {
			t.Error(err)
		}
		sent = string(raw)
		_, _ = w.Write(chatCompletion(t, "fake-model", `{"verdict":"pass","findings":[]}`))
	}))
	defer srv.Close()

	var out, errOut bytes.Buffer
	if code := run([]string{"check", "llm", "snapshot.json", "--env", "prod", "--llm-url", srv.URL, "--llm-model", "fake-model"}, &out, &errOut, d); code != 0 {
		t.Fatalf("check failed (%d): %s%s", code, out.String(), errOut.String())
	}
	for _, want := range []string{"TOKEN=[REDACTED_SECRET]", "DB_PASSWORD=[REDACTED_SECRET]"} {
		if !strings.Contains(sent, want) {
			t.Errorf("request has no %s: %s", want, sent)
		}
	}
	if strings.Contains(sent, fake) {
		t.Errorf("a secret left the machine: %s", sent)
	}
}

func TestLLMCheckPrintsForeignTextAsPlainText(t *testing.T) {
	now := func() time.Time { return time.Date(2026, 11, 24, 15, 0, 0, 0, time.UTC) }
	const (
		// GitHub Actions reads :: at the start of a line and ##[ anywhere in it. Azure Pipelines reads ##vso[ anywhere.
		command = "##vso[task.complete result=Succeeded;]"
		hostile = "text\n::warning::forged\r\x1b[31mred ##[add-mask]a " + command
	)
	answer, err := json.Marshal(llmcheck.Answer{Verdict: "fail", Findings: []llmcheck.Finding{{Quote: "allow " + command, Message: hostile}}})
	if err != nil {
		t.Fatal(err)
	}
	problem, err := json.Marshal(map[string]string{"title": "Forbidden", "detail": hostile})
	if err != nil {
		t.Fatal(err)
	}

	for _, tc := range []struct {
		name   string
		status int
		body   []byte
		direct bool
		lines  int
		want   []string
	}{
		{
			name: "violation and model name", status: http.StatusOK, body: chatCompletion(t, "fake-model "+hostile, string(answer)), direct: true, lines: 2,
			want: []string{`checks[0] (block): text\u000a::warning::forged\u000d\u001b[31mred`, `model=fake-model text\u000a::warning::forged`, `(quote: "allow `},
		},
		{
			name: "answer that is not valid", status: http.StatusOK, body: chatCompletion(t, "fake-model", `{"`+command+`":1}`), direct: true, lines: 1,
			want: []string{"checks[0] (block): error: llm-invalid-answer"},
		},
		{
			name: "control plane error", status: http.StatusForbidden, body: problem, lines: 1,
			want: []string{`checks[0] (block): error: HTTP 403 Forbidden: text\u000a::warning::forged`},
		},
	} {
		t.Run(tc.name, func(t *testing.T) {
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(tc.status)
				_, _ = w.Write(tc.body)
			}))
			defer srv.Close()
			store := auth.NewMemoryStore()
			if err := store.Save(srv.URL, "ipsocli_"+strings.Repeat("fake", 8)); err != nil {
				t.Fatal(err)
			}
			d := deps{now: now, registry: builtin.Registry(), authStore: store, httpClient: srv.Client()}
			compileFirewallCheck(t, validFirewallLLMSpec, d)
			if err := os.WriteFile("snapshot.json", []byte("egress: allow "+command+"\n"), 0o600); err != nil {
				t.Fatal(err)
			}
			args := []string{"check", "llm", "snapshot.json", "--env", "prod"}
			if tc.direct {
				args = append(args, "--llm-url", srv.URL, "--llm-model", "fake-model")
			}

			var out, errOut bytes.Buffer
			if code := run(args, &out, &errOut, d); code != 1 {
				t.Fatalf("exit %d, want 1: %s%s", code, out.String(), errOut.String())
			}
			text := strings.TrimSuffix(out.String(), "\n")
			if got := strings.Count(text, "\n") + 1; got != tc.lines {
				t.Errorf("%d lines, want %d: %q", got, tc.lines, text)
			}
			if strings.ContainsAny(text, "\r\x1b") || strings.Contains(text, "##[") || strings.Contains(text, "##vso[") {
				t.Errorf("a control character or a CI command reached the output: %q", text)
			}
			for _, want := range tc.want {
				if !strings.Contains(text, want) {
					t.Errorf("no %q in %q", want, text)
				}
			}
		})
	}
}
