package semgrep

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"

	"github.com/ipsofacto-io/ipso/internal/compiler/compilertest"
)

// Fixtures end in .fixture so CodeQL and the org Semgrep scan do not treat the deliberate violations as source.
func TestTemplates(t *testing.T) {
	ids := templateIDs()
	if strings.Join(ids, "\n") != strings.Join(wantTemplateIDs, "\n") {
		t.Fatalf("templates\n%s\nwant\n%s", strings.Join(ids, "\n"), strings.Join(wantTemplateIDs, "\n"))
	}
	rows := make([]Template, 0, len(ids))
	required := map[string]struct{}{}
	for _, id := range ids {
		src, ok := lookup(id)
		if !ok {
			t.Fatalf("missing template %s", id)
		}
		if _, err := compileConfig(src, "block"); err != nil {
			t.Fatalf("%s: %v", id, err)
		}
		row, err := readTemplate(id, src)
		if err != nil {
			t.Fatalf("%s: %v", id, err)
		}
		rows = append(rows, row)
		ruleID := strings.ReplaceAll(id, "/", ".")
		dir, name, _ := strings.Cut(id, "/")
		for _, language := range row.Languages {
			ext, known := languageExt[language]
			if !known {
				t.Fatalf("%s: no fixture extension for %s", id, language)
			}
			rel := filepath.ToSlash(filepath.Join("testdata", "fixtures", dir, name+"."+ext+".fixture"))
			required[rel] = struct{}{}
			body, err := os.ReadFile(rel)
			if err != nil {
				t.Fatalf("%s: %v", rel, err)
			}
			text := string(body)
			if !strings.Contains(text, "ruleid: "+ruleID) || !strings.Contains(text, "ok: "+ruleID) {
				t.Errorf("%s: want ruleid and ok for %s", rel, ruleID)
			}
		}
	}
	checkOrphans(t, required)
	checkDoc(t, rows)
}

func TestTemplatesCatalog(t *testing.T) {
	got := Templates()
	if len(got) != len(wantTemplateIDs) {
		t.Fatalf("catalog has %d templates, want %d", len(got), len(wantTemplateIDs))
	}
	for i, entry := range got {
		if entry.ID != wantTemplateIDs[i] || entry.Title == "" || len(entry.Languages) == 0 {
			t.Fatalf("entry %d %#v", i, entry)
		}
	}
	got[0].Languages[0] = "changed"
	if Templates()[0].Languages[0] == "changed" {
		t.Fatal("Templates shares its slices with the caller")
	}
}

func checkOrphans(t *testing.T, required map[string]struct{}) {
	t.Helper()
	err := filepath.WalkDir(filepath.Join("testdata", "fixtures"), func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			return nil
		}
		rel := filepath.ToSlash(path)
		if _, ok := required[rel]; !ok {
			t.Errorf("orphan fixture %s", rel)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
}

func checkDoc(t *testing.T, rows []Template) {
	t.Helper()
	sort.Slice(rows, func(i, j int) bool { return rows[i].ID < rows[j].ID })
	got := renderDoc(rows)
	path := filepath.Join("..", "..", "..", "docs", "semgrep-templates.md")
	if compilertest.Updating() {
		if err := os.WriteFile(path, []byte(got), 0o644); err != nil {
			t.Fatal(err)
		}
		return
	}
	body, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read docs/semgrep-templates.md: %v (go test ./internal/compiler/semgrep -update)", err)
	}
	if string(body) != got {
		t.Fatalf("docs/semgrep-templates.md drifted\n%s", got)
	}
}

func renderDoc(rows []Template) string {
	var b strings.Builder
	b.WriteString("# Semgrep templates\n\n")
	b.WriteString("## Context\n\n")
	b.WriteString("Tom, a backend developer in an online shop, adds delivery prices to the checkout. One line of Python asks the carrier's service for a quote. It's fast in every test. On a busy Saturday the carrier's service stops answering, and the checkout stops with it.\n\n")
	b.WriteString("## Problem\n\n")
	b.WriteString("`requests` waits for an answer without a time limit unless you give it one, so every customer who reached that line kept a worker busy. The team knew that. It's in the notes of the last incident: every outgoing call has a timeout. But a decision about source code needs a rule, or it depends on who reviews. Writing that rule by hand repeats a pattern the CLI already ships.\n\n")
	b.WriteString("## Before you start\n\n")
	b.WriteString("`ipso check semgrep` needs Semgrep on `PATH`, in the version that [the CLI reference](cli-reference.md) names. Severity follows the check mode. The languages column is what the rule analyzes.\n\n")
	b.WriteString("## Solution\n\n")
	b.WriteString("A check with `engine: semgrep` and `ref: ipso:<id>` compiles one of these templates. Each template is one Semgrep rule. The output below comes from a run by hand with the pinned Semgrep.\n\n")
	b.WriteString("### 1. James: name the template in the decision\n\n")
	b.WriteString("James, a staff engineer, writes the lesson down as a decision. The rule is already in [the table](#templates):\n\n")
	b.WriteString("```yaml\nchecks:\n  - engine: semgrep\n    ref: ipso:python/requests-timeout\n```\n\n")
	b.WriteString("### 2. Tom: check the code\n\n")
	b.WriteString("This is Tom's line in `shop/shipping.py`:\n\n")
	b.WriteString("```python\nrequests.get(\"https://rates.example.com/v1/quote\", params={\"order\": order_id})\n```\n\n")
	b.WriteString("```bash\nipso compile\nipso check semgrep shop\n```\n\n")
	b.WriteString("```text\ndocs/decisions/requests-timeout.md: checks[0] (semgrep): compiled 1 artifact\nrequests-timeout: checks[0] (block): python.requests-timeout shop/shipping.py:5\n```\n\n")
	b.WriteString("The check exits `1` and names the file and the line. Tom adds `timeout=3`:\n\n")
	b.WriteString("```text\nrequests-timeout: checks[0] (block): pass\n```\n\n")
	b.WriteString("Next time the carrier is slow, the call gives up after three seconds without an answer, and the checkout can show a standard price.\n\n")
	b.WriteString("### Templates\n\n")
	b.WriteString("| id | title | languages |\n| --- | --- | --- |\n")
	for _, row := range rows {
		fmt.Fprintf(&b, "| `%s` | %s | %s |\n", row.ID, row.Title, strings.Join(row.Languages, ", "))
	}
	b.WriteString("\n")
	b.WriteString("## Check the result\n\n")
	b.WriteString("`ipso check semgrep` runs the compiled rule. A match follows the check mode.\n\n")
	b.WriteString("## Limits\n\n")
	b.WriteString("A template covers the languages in its row. It is not a custom Semgrep rule, and it does not run a scanner other than Semgrep.\n\n")
	b.WriteString("## Next\n\n")
	b.WriteString("A hand-written ESLint file is [eslint-rules.md](eslint-rules.md). See working Semgrep template examples in the [`ipsofacto-io/examples` TypeScript](https://github.com/ipsofacto-io/examples/tree/main/typescript) and [JVM](https://github.com/ipsofacto-io/examples/tree/main/jvm) folders. The command is in the [CLI reference](cli-reference.md).\n")
	return b.String()
}

var languageExt = map[string]string{
	"go":         "go",
	"java":       "java",
	"javascript": "js",
	"python":     "py",
	"typescript": "ts",
}

var wantTemplateIDs = []string{
	"go/http-client-timeout",
	"go/sql-no-string-query",
	"go/use-slog",
	"java/no-system-out",
	"java/sql-no-string-query",
	"javascript/no-eval",
	"javascript/no-inner-html",
	"python/no-pickle",
	"python/no-shell-true",
	"python/requests-timeout",
}
