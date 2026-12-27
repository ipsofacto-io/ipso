package cli

import (
	"debug/buildinfo"
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"runtime/debug"
	"strings"
	"testing"

	"github.com/ipsofacto-io/ipso/internal/compiler"
)

func TestDescribeBuild(t *testing.T) {
	const (
		commit = "85de16649a51de2edd68517e34bbb435ce8278b2"
		date   = "2026-12-27T11:23:10Z"
	)
	vcs := []debug.BuildSetting{{Key: "vcs", Value: "git"}, {Key: "vcs.revision", Value: commit}, {Key: "vcs.time", Value: date}}
	unknown := [3]string{"dev", "none", "unknown"}
	for name, test := range map[string]struct {
		set  [3]string
		info *debug.BuildInfo
		want [3]string
	}{
		"set with -X": {
			set:  [3]string{"0.8.0", "abc", "today"},
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.9.0"}, Settings: vcs},
			want: [3]string{"0.8.0", "abc", "today"},
		},
		"only the version set with -X": {
			set:  [3]string{"0.8.0"},
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.9.0"}, Settings: vcs},
			want: [3]string{"0.8.0", commit, date},
		},
		"go install at a version": {
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.8.1"}},
			want: [3]string{"0.8.1", "none", "unknown"},
		},
		"checkout with changes": {
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.8.1-0.20261227112310-85de16649a51+dirty"}, Settings: vcs},
			want: [3]string{"0.8.1-0.20261227112310-85de16649a51+dirty", commit, date},
		},
		"replaced by a directory": {
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.8.1", Replace: &debug.Module{Version: "(devel)"}}},
			want: unknown,
		},
		"replaced by a fork": {
			info: &debug.BuildInfo{Main: debug.Module{Version: "v0.8.1", Replace: &debug.Module{Version: "v0.8.2"}}},
			want: [3]string{"0.8.2", "none", "unknown"},
		},
		"no version known to Go": {
			info: &debug.BuildInfo{Main: debug.Module{Version: "(devel)"}},
			want: unknown,
		},
		"empty build information": {info: &debug.BuildInfo{}, want: unknown},
		"no build information":    {want: unknown},
	} {
		t.Run(name, func(t *testing.T) {
			var got [3]string
			got[0], got[1], got[2] = describeBuild(test.set[0], test.set[1], test.set[2], test.info)
			if got != test.want {
				t.Fatalf("got %q, want %q", got, test.want)
			}
		})
	}
}

// TestBinaryVersion asks the real command, because only a linked binary shows that -X reaches the variables,
// and Go gives a test binary no version.
func TestBinaryVersion(t *testing.T) {
	t.Run("set with -X", func(t *testing.T) {
		const set = "-X github.com/ipsofacto-io/ipso/internal/cli."
		ipsoOnPath(t, "-ldflags", set+"Version=1.2.3 "+set+"Commit=abc "+set+"Date=today")
		line, report := versionsOnPath(t)
		if line != "ipso 1.2.3 (abc, today)" || report != "1.2.3" {
			t.Fatalf("--version prints %q, the report says %q", line, report)
		}
	})
	t.Run("build information", func(t *testing.T) {
		ipsoOnPath(t)
		path, err := exec.LookPath("ipso")
		if err != nil {
			t.Fatal(err)
		}
		info, err := buildinfo.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		want := strings.TrimPrefix(info.Main.Version, "v")
		if want == "(devel)" {
			want = "dev" // The source is not in a repository, or GOFLAGS turns the stamp off.
		}
		line, report := versionsOnPath(t)
		if !strings.HasPrefix(line, "ipso "+want+" (") || report != want {
			t.Fatalf("--version prints %q, the report says %q, want %q", line, report, want)
		}
	})
}

// versionsOnPath returns the first line of ipso --version and the version in a verdict report.
func versionsOnPath(t *testing.T) (string, string) {
	t.Helper()
	root := t.TempDir()
	writeRepoFile(t, root, "plan.json", `{"format_version":"1.2","resource_changes":[]}`)
	ipso := func(args ...string) string {
		command := exec.Command("ipso", args...)
		command.Dir = root
		out, err := command.CombinedOutput()
		if err != nil {
			t.Fatalf("ipso %v: %v %s", args, err, out)
		}
		return string(out)
	}
	line, _, _ := strings.Cut(ipso("--version"), "\n")
	ipso("compile")
	ipso("check", "plan", "plan.json", "--report", "report.json")
	body, err := os.ReadFile(filepath.Join(root, "report.json"))
	if err != nil {
		t.Fatal(err)
	}
	var report compiler.PlanReport
	if err := json.Unmarshal(body, &report); err != nil {
		t.Fatal(err)
	}
	return line, report.IpsoVersion
}
