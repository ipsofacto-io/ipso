import type { Diagram } from "./model";

export const reference: Record<string, Diagram> = {
  "/reference": {
    kind: "map", root: "What are you looking up?",
    caption: "Start with the interface you use to avoid confusing local checks with server operations.",
    branches: [
      { title: "Command", detail: "Flags and exit codes", icon: "terminal", href: "/reference/cli/cli-reference" },
      { title: "Record", detail: "Fields and formats", icon: "file", href: "/reference/edr/schemas" },
      { title: "Service", detail: "Processes and storage", icon: "server", href: "/reference/server/architecture" },
      { title: "Request", detail: "HTTP calls and results", icon: "code", href: "/reference/api" },
    ],
  },
  "/reference/cli/cli-reference": {
    kind: "sequence", caption: "A valid record is not a passing engine check. Choose the command for the evidence you need.",
    points: [
      { title: "ipso check", detail: "Validate the decision files.", icon: "file" },
      { title: "ipso compile", detail: "Prepare rules for decisions in force.", icon: "terminal" },
      { title: "ipso check <engine>", detail: "Evaluate the appropriate input and report a verdict.", icon: "check" },
    ],
  },
  "/reference/cli/mcp": {
    kind: "sequence", caption: "Ask about the current checkout without logging in or sending the repository to a server.",
    points: [
      { title: "Coding agent", detail: "Start the process at the repository root.", icon: "terminal" },
      { title: "ipso mcp", detail: "Receive the tool call over standard input.", icon: "code" },
      { title: "Local answer", detail: "Return the checkout’s decisions over standard output.", icon: "file" },
    ],
  },
  "/reference/cli/sarif": {
    kind: "fork", caption: "Publish findings at the right file paths without changing the job’s exit status.",
    single: { title: "Repository root", detail: "Use the checkout as the base for relative paths.", icon: "code" },
    action: { title: "Engine check", detail: "Request a separate file with --sarif.", icon: "terminal" },
    pair: [
      { title: "GitHub", detail: "Upload the run for code scanning.", tool: "github" },
      { title: "CI job", detail: "Use the original exit code.", icon: "check" },
    ],
  },
  "/reference/cli/security": {
    kind: "boundaries", caption: "Choose the least access a check needs. Local execution does not isolate a subprocess from its environment.",
    points: [
      { title: "Validation", detail: "Read decision files offline without executing their prose.", icon: "file" },
      { title: "External engine", detail: "A local process can inherit the runner’s environment.", icon: "terminal" },
      { title: "Optional requests", detail: "Probes contact a public URL. Model checks can send redacted input.", icon: "network", optional: true },
    ],
  },
  "/reference/cli/telemetry": {
    kind: "fork", caption: "Approve the CLI knowing that a command contacts a service only to do its job, and that nobody receives usage data.",
    single: { title: "ipso command", detail: "On a laptop, in CI or in an agent hook.", icon: "terminal" },
    action: { title: "Does the job need a service?", detail: "Most commands read local files only.", icon: "search" },
    pair: [
      { title: "No", detail: "Nothing leaves the machine.", icon: "lock" },
      { title: "Yes", detail: "Contact the address you configured or a decision names, without usage data.", icon: "network" },
    ],
  },
  "/reference/edr/v0.2": {
    kind: "map", root: "Draft 0.2 record",
    caption: "Keep the assumptions behind a decision with the record. Older 0.1 validators reject the new premises field.",
    branches: [
      { title: "Frontmatter", detail: "Keep edr: 1 and identify the owner and scope." },
      { title: "Premises", detail: "Optionally list the assumptions in the frontmatter.", icon: "search" },
      { title: "Body", detail: "Explain the decision and how to verify it.", icon: "book" },
    ],
  },
  "/reference/edr/v1.0": {
    kind: "map", root: "One stable EDR 1.0 file",
    caption: "Use the stable format without rewriting a valid 0.2 record. The schema identifier changes, not the document shape.",
    branches: [
      { title: "Frontmatter", detail: "Record ownership, scope and dates with edr: 1." },
      { title: "Checks field", detail: "Associate the decision with its verification rules.", icon: "check" },
      { title: "Body", detail: "Keep the rationale and alternatives in readable sections.", icon: "book" },
    ],
  },
  "/reference/edr/v1.1": {
    kind: "map", root: "EDR 1.1 check",
    caption: "Add a model rubric or a freshness limit without changing existing 1.0 records.",
    branches: [
      { title: "engine: llm", detail: "A model check needs a repository-relative rubric reference.", icon: "file" },
      { title: "max_age_days", detail: "Optionally set a verdict lifetime of 1 to 365 days.", icon: "clock" },
    ],
  },
  "/reference/edr/v1.2": {
    kind: "map", root: "EDR 1.2 premise probe",
    caption: "Choose the probe that matches the evidence: a value in a structured response or a passage in a document.",
    branches: [
      { title: "JSON value", detail: "Use a pointer and an equality or version condition.", icon: "code" },
      { title: "kind: prompt", detail: "Name a prose URL. Omit pointer, equals and semver.", icon: "book" },
    ],
  },
  "/reference/edr/migrating": {
    kind: "timeline", caption: "Upgrade the validator before using new fields. Valid older records keep edr: 1 throughout.",
    points: [
      { title: "0.2 to 1.0", detail: "Register the stable schema identifier.", icon: "file" },
      { title: "1.1", detail: "Accept model checks and verdict age limits.", icon: "clock" },
      { title: "1.2", detail: "Recognize prompt probes and their field restrictions.", icon: "search" },
    ],
  },
  "/reference/edr/schemas": {
    kind: "map", root: "Which features must the validator understand?",
    caption: "Select the schema for the edition you support. The edr: 1 field alone cannot distinguish these files.",
    branches: [
      { title: "Draft 0.2", detail: "Draft premises", href: "/schema/edr-v0.2.schema.json" },
      { title: "Stable 1.0", detail: "Frozen 0.2 shape", href: "/schema/edr-v1.0.schema.json" },
      { title: "1.1", detail: "Model checks and freshness", href: "/schema/edr-v1.1.schema.json" },
      { title: "1.2", detail: "Prose probes", href: "/schema/edr-v1.2.schema.json" },
    ],
  },
  "/reference/edr/examples/tls-on-public-ingress": {
    kind: "sequence", caption: "Keep credentials off plain HTTP. This accepted decision still needs manual review because it lists no automated checks.",
    points: [
      { title: "HTTP request", detail: "A client reaches the public listener.", icon: "network" },
      { title: "Redirect only", detail: "Point the client to the HTTPS address.", icon: "branch" },
      { title: "TLS ingress", detail: "Terminate the encrypted connection at the public entry point.", icon: "lock" },
    ],
  },
  "/reference/edr/examples/public-read-buckets": {
    kind: "map", root: "Publish a static site",
    caption: "The public bucket proposal was rejected. Recording the rejection prevents a future reader from mistaking it for permission.",
    branches: [
      { title: "Rejected", detail: "Visitors read directly from a public bucket.", failure: true },
      { title: "Retained", detail: "Visitors use the CDN. The origin bucket stays private.", icon: "lock" },
    ],
  },
  "/reference/edr/examples/import-boundaries": {
    kind: "fork", caption: "Keep services independently deployable. The example warns about private imports rather than blocking them.",
    single: { title: "Calling service", detail: "Import a package from another service.", icon: "code" },
    action: { title: "Import boundary", detail: "Check which package the import targets.", icon: "search" },
    pair: [
      { title: "Public package", detail: "The intended interface.", icon: "check" },
      { title: "Internal module", detail: "Warn about coupling.", icon: "lock" },
    ],
  },
  "/reference/server/architecture": {
    kind: "join", caption: "Separate interactive requests from background work while keeping the registry and job queue in one database.",
    pair: [
      { title: "API", detail: "Serve browser and CLI requests.", icon: "server" },
      { title: "Worker", detail: "Process queued jobs.", icon: "clock" },
    ],
    action: { title: "PostgreSQL", detail: "Store decisions, identities and jobs.", tool: "postgresql" },
    single: { title: "Tenant view", detail: "Row policies limit which records the application can see.", icon: "lock" },
  },
  "/reference/server/roles": {
    kind: "fork", caption: "Grant only the permissions an action needs. An administrator role does not itself authorize a waiver.",
    single: { title: "Authenticated caller", detail: "Identify the principal and tenant.", icon: "user" },
    action: { title: "Role policy", detail: "Compare the requested action with applicable bindings.", icon: "lock" },
    pair: [
      { title: "Authorized", detail: "Run the operation.", icon: "check" },
      { title: "No permission", detail: "Return 403 without disclosing the resource.", failure: true },
    ],
  },
  "/reference/server/tenants": {
    kind: "map", root: "Active tenant",
    caption: "Distinguish copying a tenant from deleting one. Restoring an archive creates a separate tenant.",
    branches: [
      { title: "Export", detail: "Encrypt a snapshot for its recipient.", icon: "archive" },
      { title: "Restore from export", detail: "Load the archive under a fresh tenant ID.", icon: "server" },
      { title: "Offboard", detail: "Delete live tenant data and record a tombstone.", icon: "lock" },
    ],
  },
  "/reference/server/database": {
    kind: "map", root: "Database administrator prepares two login roles",
    caption: "Keep schema ownership separate from the credentials used to serve requests.",
    branches: [
      { title: "ipso_migrate", detail: "Own the schema and create runtime grants.", icon: "lock" },
      { title: "ipso_app", detail: "Use limited grants without owning tables or bypassing row policies.", icon: "server" },
    ],
  },
  "/reference/server/audit-log": {
    kind: "sequence", caption: "Trace a recorded write in order and check the integrity of one tenant’s history independently.",
    points: [
      { title: "Person’s write", detail: "Record the action and affected IDs in the same transaction.", icon: "user" },
      { title: "Tenant chain", detail: "Link each numbered entry to the preceding hash.", icon: "lock" },
      { title: "Verification", detail: "The operator checks the sequence and its links.", icon: "search" },
    ],
  },
  "/reference/server/verdicts": {
    kind: "join", caption: "Show the result for the right repository and commit without uploading source, the plan or the SARIF file.",
    pair: [
      { title: "GitHub Actions", detail: "A job token identifies the run.", tool: "github" },
      { title: "Verdict report", detail: "Provide results, counts and hashes." },
    ],
    action: { title: "POST /v1/verdicts", detail: "Resolve the tenant from the installation binding.", icon: "lock" },
    single: { title: "Stored verdicts", detail: "Review the run by repository or decision.", icon: "check" },
  },
  "/reference/server/web-app": {
    kind: "map", root: "What do you need to do in the browser?",
    caption: "Use the registry for current decisions, the queues for pending work and the audit view for past evidence.",
    branches: [
      { title: "Registry", detail: "Inspect a decision and its latest verdicts.", icon: "book" },
      { title: "Review", detail: "Approve or reject proposals if your role permits it.", icon: "user" },
      { title: "Audit", detail: "Look up a merge. Missing evidence means unknown, not passing.", icon: "search" },
    ],
  },
  "/reference/server/telemetry": {
    kind: "fork", caption: "Control whether long-running services export operational data. One-shot commands never send telemetry.",
    single: { title: "Server process", detail: "API, worker, webhooks or run tasks", icon: "server" },
    action: { title: "OpenTelemetry", detail: "Read the process settings on startup.", tool: "opentelemetry" },
    pair: [
      { title: "Off by default", detail: "No endpoint or SDK disabled: no export.", icon: "lock" },
      { title: "Enabled", detail: "Send traces and metrics over OTLP/HTTP.", icon: "network" },
    ],
  },
  "/reference/server/evals": {
    kind: "fork", caption: "Catch scoring regressions without calling a model provider from pull requests.",
    single: { title: "Six synthetic suites", detail: "Exercise the same tasks with known answers." },
    action: { title: "Route selection", detail: "Compare scores to the matching baseline and shared floors.", icon: "search" },
    pair: [
      { title: "Pull request", detail: "Replay recorded local answers.", icon: "branch" },
      { title: "Main branch", detail: "Run scheduled or manual provider evaluations.", icon: "server" },
    ],
  },
};
