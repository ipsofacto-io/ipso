package cli

import (
	"cmp"
	"runtime/debug"
	"strings"
)

// Version, Commit, and Date are set with -X at release time. They have no value here, so init can tell what
// -X set and leave it alone.
var Version, Commit, Date string

func init() {
	info, _ := debug.ReadBuildInfo()
	Version, Commit, Date = describeBuild(Version, Commit, Date, info)
}

// describeBuild fills in what -X did not set from the build information in the binary, which is all that
// go install leaves. info is nil when the binary has none.
//
// A build from a checkout gets the version that Go derives from the last tag and the commit, such as
// 0.8.1-0.20261227112310-85de16649a51, with +dirty when files were changed. Reports, SARIF, and the MCP
// server carry only the version, and "dev" would not tell which source they come from.
func describeBuild(version, commit, date string, info *debug.BuildInfo) (string, string, string) {
	if info != nil {
		module := info.Main
		if module.Replace != nil {
			// The code is that of the replacement. The version of the module is only the one that was required.
			module = *module.Replace
		}
		if module.Version != "(devel)" {
			version = cmp.Or(version, strings.TrimPrefix(module.Version, "v"))
		}
		for _, setting := range info.Settings {
			switch setting.Key {
			case "vcs.revision":
				commit = cmp.Or(commit, setting.Value)
			case "vcs.time":
				date = cmp.Or(date, setting.Value)
			}
		}
	}
	return cmp.Or(version, "dev"), cmp.Or(commit, "none"), cmp.Or(date, "unknown")
}
