package cli

import (
	"go/parser"
	"go/token"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/ipsofacto-io/ipso/internal/compiler/builtin"
)

// networkFiles are the files that may open a connection. docs/telemetry.md promises that the CLI sends no
// usage data, and docs/security.md lists what each command contacts. Review both before adding a file here.
var networkFiles = []string{
	"internal/auth/auth.go",
	"internal/cli/cli.go",
	"internal/cli/llm.go",
	"internal/premise/client.go",
	"internal/premise/policy.go",
	"internal/premise/premisetest/premisetest.go",
	"pkg/premisecheck/premisecheck.go",
}

// opensNetwork reports whether an import can open a connection. The excluded packages only parse.
func opensNetwork(path string) bool {
	switch path {
	case "net/mail", "net/netip", "net/url":
		return false
	case "net", "crypto/tls":
		return true
	}
	return strings.HasPrefix(path, "net/") || strings.HasPrefix(path, "golang.org/x/net/") || strings.HasPrefix(path, "google.golang.org/grpc")
}

func TestOnlyKnownFilesReachTheNetwork(t *testing.T) {
	root := filepath.Join("..", "..")
	var got []string
	for _, dir := range []string{"cmd", "internal", "pkg"} {
		err := filepath.WalkDir(filepath.Join(root, dir), func(path string, entry fs.DirEntry, err error) error {
			if err != nil {
				return err
			}
			if entry.IsDir() {
				if entry.Name() == "testdata" {
					return fs.SkipDir
				}
				return nil
			}
			if !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") {
				return nil
			}
			file, err := parser.ParseFile(token.NewFileSet(), path, nil, parser.ImportsOnly)
			if err != nil {
				return err
			}
			for _, spec := range file.Imports {
				name, err := strconv.Unquote(spec.Path.Value)
				if err != nil {
					return err
				}
				if opensNetwork(name) {
					rel, err := filepath.Rel(root, path)
					if err != nil {
						return err
					}
					got = append(got, filepath.ToSlash(rel))
					break
				}
			}
			return nil
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	slices.Sort(got)
	if !slices.Equal(got, networkFiles) {
		t.Errorf("files that can open a connection:\n%s\nwant:\n%s\nReview docs/telemetry.md and docs/security.md before changing networkFiles.", strings.Join(got, "\n"), strings.Join(networkFiles, "\n"))
	}
}

type refuseRequests struct{ t *testing.T }

func (r refuseRequests) RoundTrip(req *http.Request) (*http.Response, error) {
	r.t.Errorf("unexpected request to %s", req.URL)
	return nil, http.ErrUseLastResponse
}

func TestLocalCommandsSendNothing(t *testing.T) {
	valid := readFixture(t, "valid.md")
	for name, value := range map[string]string{"DO_NOT_TRACK unset": "", "DO_NOT_TRACK=1": "1"} {
		t.Run(name, func(t *testing.T) {
			t.Setenv("DO_NOT_TRACK", value)
			if value == "" {
				if err := os.Unsetenv("DO_NOT_TRACK"); err != nil {
					t.Fatal(err)
				}
			}
			refuse := refuseRequests{t}
			original := http.DefaultTransport
			http.DefaultTransport = refuse
			t.Cleanup(func() { http.DefaultTransport = original })

			root := t.TempDir()
			withDir(t, root)
			writeRepoFile(t, root, "docs/decisions/01-tls.md", string(valid))
			d := deps{now: time.Now, registry: builtin.Registry(), stdin: strings.NewReader(""), httpClient: &http.Client{Transport: refuse}}
			for _, command := range []string{"init", "check", "compile"} {
				var stdout, stderr strings.Builder
				if code := run([]string{command}, &stdout, &stderr, d); code != 0 {
					t.Fatalf("%s code %d\n%s\n%s", command, code, stdout.String(), stderr.String())
				}
			}
		})
	}
}
