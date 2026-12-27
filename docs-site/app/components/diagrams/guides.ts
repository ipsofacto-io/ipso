import type { Diagram } from "./model";

export const guides: Record<string, Diagram> = {
  "/how-to": {
    kind: "map", root: "Where do you want feedback?",
    caption: "Choose the guide for the moment you want to catch a violation.",
    branches: [
      { title: "Before an edit", detail: "Ask a local hook.", icon: "code", href: "/how-to/hooks" },
      { title: "Before deployment", detail: "Check a saved plan.", icon: "file", href: "/how-to/terraform-plan" },
      { title: "Before merge", detail: "Require a passing job.", icon: "branch", href: "/how-to/ci" },
      { title: "In the catalog", detail: "Read stored verdicts.", icon: "search", href: "/how-to/backstage" },
    ],
  },
  "/how-to/terraform-plan": {
    kind: "join", caption: "Check what the plan would change without applying it or contacting a cloud account.",
    pair: [
      { title: "Compiled rules", detail: "Local build or signed bundle", icon: "code" },
      { title: "Terraform plan", detail: "Export the saved plan as JSON.", tool: "terraform" },
    ],
    action: { title: "ipso check plan", detail: "Compare both inputs locally.", icon: "terminal" },
    single: { title: "Exit status", detail: "A blocking violation or evaluation error returns 1.", icon: "check" },
  },
  "/how-to/hooks": {
    kind: "boundaries", caption: "A hook can prevent an edit on one machine. Only a required check covers every pull request.",
    points: [
      { title: "Hook installed", detail: "The agent asks before writing. A supported deny stops the edit.", icon: "lock" },
      { title: "No hook", detail: "The edit can reach the branch without a local decision.", icon: "code" },
      { title: "Required CI job", detail: "A blocking failure stops either change from merging.", icon: "branch" },
    ],
  },
  "/how-to/backstage": {
    kind: "sequence", caption: "See which decisions apply to a service without running checks in the catalog or exposing the token to the browser.",
    points: [
      { title: "Backstage entity", detail: "Identify the environment and repositories.", tool: "backstage" },
      { title: "Plugin backend", detail: "Resolve decisions and read verdicts with a read-only token.", icon: "lock" },
      { title: "Catalog card", detail: "A pass needs a latest pass for every check in every mapped repository.", icon: "check" },
    ],
  },
  "/how-to/baseline": {
    kind: "fork", caption: "Start enforcing a decision today without letting new violations hide among old ones.",
    single: { title: "First scan", detail: "Save the existing fingerprints and compile again." },
    action: { title: "Next check", detail: "Compare each finding with the baseline.", icon: "search" },
    pair: [
      { title: "Already recorded", detail: "The finding is waived.", icon: "check" },
      { title: "New fingerprint", detail: "The finding still fails the check.", failure: true },
    ],
  },
  "/how-to/cli/hooks": {
    kind: "fork", caption: "Choose the hook for your agent: the same local verdict can lead to different prompts.",
    single: { title: "Proposed edit", detail: "The agent sends a supported tool event.", icon: "code" },
    action: { title: "ipso hook", detail: "Read the local build before the write.", icon: "terminal" },
    pair: [
      { title: "Block", detail: "Deny where the agent supports it.", failure: true },
      { title: "Warn", detail: "Ask if supported. Check the agent matrix for exceptions.", icon: "user" },
    ],
  },
  "/how-to/cli/platforms": {
    kind: "sequence", caption: "Stop a hosted run on its own worker without sending the plan to a separate service.",
    points: [
      { title: "OpenTofu run", detail: "The worker produces a plan and exports JSON.", tool: "opentofu" },
      { title: "Post-plan hook", detail: "Run ipso check plan with rules the change cannot edit.", icon: "terminal" },
      { title: "Nonzero exit", detail: "The platform stops the run before apply.", failure: true },
    ],
  },
  "/how-to/cli/rules-files": {
    kind: "sequence", caption: "Give agents current guidance even without hooks. Instructions alone cannot block a write.",
    points: [
      { title: "Decisions in force", detail: "Select records by status and date.", icon: "clock" },
      { title: "ipso rules generate", detail: "Write the managed instructions.", icon: "terminal" },
      { title: "Agent files", detail: "Run ipso rules check to catch stale guidance.", icon: "book" },
    ],
  },
  "/how-to/cli/github-action": {
    kind: "fork", caption: "Keep the evidence a reviewer needs even when the check fails.",
    single: { title: "GitHub Actions", detail: "Check out the proposed change on the runner.", tool: "github" },
    action: { title: "One check", detail: "Produce findings and a verdict report locally.", icon: "terminal" },
    pair: [
      { title: "Code scanning", detail: "Upload the SARIF findings.", icon: "search" },
      { title: "Workflow artifact", detail: "Keep SARIF and the report together.", icon: "archive" },
    ],
  },
  "/how-to/cli/gitlab": {
    kind: "fork", caption: "A failed job can explain a problem on the merge request without necessarily blocking the merge.",
    single: { title: "GitLab runner", detail: "Run the component on the proposed change.", icon: "terminal" },
    action: { title: "Failed check", detail: "Write evidence and exit nonzero.", icon: "terminal" },
    pair: [
      { title: "Reports tab", detail: "Show the Code Quality findings.", icon: "search" },
      { title: "Merge blocked", detail: "Only if a passing pipeline is required.", failure: true },
    ],
  },
  "/how-to/cli/azure-pipelines": {
    kind: "sequence", caption: "Separate checking from publishing so a failed job still leaves a report, without giving the task a token.",
    points: [
      { title: "Azure Pipelines", detail: "Run one check on the build agent.", icon: "terminal" },
      { title: "Temporary directory", detail: "Collect SARIF and the verdict report.", icon: "archive" },
      { title: "Publish step", detail: "Keep the evidence on success or failure.", icon: "check" },
    ],
  },
  "/how-to/cli/atlantis": {
    kind: "sequence", caption: "Reject the plan during review, before anyone can apply it with a comment.",
    points: [
      { title: "Atlantis", detail: "A pull request comment triggers a plan.", tool: "atlantis" },
      { title: "Plan stage", detail: "The server workflow checks the plan JSON.", icon: "server" },
      { title: "Blocking finding", detail: "The stage fails. This plan cannot be applied.", failure: true },
    ],
  },
  "/how-to/cli/kubernetes": {
    kind: "sequence", caption: "Check the manifests a deployment would use without cluster credentials.",
    points: [
      { title: "Chart or overlay", detail: "Choose the values for the target environment.", icon: "code" },
      { title: "ipso render", detail: "Write plain manifests locally.", icon: "terminal" },
      { title: "Kubernetes objects", detail: "Evaluate the rendered files against compiled checks.", tool: "kubernetes" },
    ],
  },
  "/how-to/cli/baseline": {
    kind: "timeline", caption: "The baseline can shrink but it cannot absorb new findings. Recompile after each change.",
    points: [
      { title: "create", detail: "Record fingerprints A and B.", icon: "file" },
      { title: "update", detail: "A is fixed. Remove A and keep only B.", icon: "clock" },
      { title: "next check", detail: "B is covered. If A returns, it counts again.", icon: "search" },
    ],
  },
  "/how-to/cli/adapters": {
    kind: "join", caption: "Match each exported artifact to its own policy target. The checker never runs the tool that produced it.",
    pair: [
      { title: "Saved input", detail: "A preview or a synthesized template." },
      { title: "Matching policy", detail: "Compile rules for that artifact type.", icon: "code" },
    ],
    action: { title: "Local adapter", detail: "Read the file as written, without resolving expressions.", icon: "terminal" },
    single: { title: "Verdict", detail: "Use the same reporting and waiver workflow across targets.", icon: "check" },
  },
  "/how-to/cli/templates": {
    kind: "sequence", caption: "Reuse a built-in denial rule instead of maintaining a policy file for each decision.",
    points: [
      { title: "Template reference", detail: "Choose an ipso: identifier for the resource." },
      { title: "ipso compile", detail: "Prepare the rule for the plan target.", icon: "terminal" },
      { title: "Terraform plan check", detail: "A denial identifies the resource address and explains why.", tool: "terraform" },
    ],
  },
  "/how-to/cli/eslint-rules": {
    kind: "sequence", caption: "Keep the decision in control of lint severity even when source files try to disable a rule.",
    points: [
      { title: "Rule JSON", detail: "Reference it from the decision." },
      { title: "Generated config", detail: "Map block to error and disable inline overrides.", icon: "code" },
      { title: "ESLint", detail: "Run the pinned installation outside the repository.", tool: "eslint" },
    ],
  },
  "/how-to/cli/semgrep-templates": {
    kind: "sequence", caption: "Select a pattern by language and let the decision set its severity.",
    points: [
      { title: "Template ID", detail: "Pick the source pattern you want to catch." },
      { title: "ipso compile", detail: "Turn the reference into one rule.", icon: "terminal" },
      { title: "Semgrep", detail: "Find matching code in the supported languages.", tool: "semgrep" },
    ],
  },
  "/how-to/cli/archunit-rules": {
    kind: "sequence", caption: "Turn package boundaries into executable tests while keeping compilation separate from evaluation.",
    points: [
      { title: "JSON rules", detail: "Name packages and forbidden dependencies." },
      { title: "Generated test", detail: "Compile writes ArchitectureTest.java without starting a JVM.", icon: "code" },
      { title: "ArchUnit", detail: "Run the test against application classes to find forbidden edges.", tool: "archunit" },
    ],
  },
  "/how-to/cli/llm-checks": {
    kind: "sequence", caption: "The model judges the text and ipso checks its quote. The answer can still vary, and a pass isn't proof.",
    points: [
      { title: "ipso check llm", detail: "Remove known secret patterns from the input, then send it with the question.", icon: "terminal" },
      { title: "Your model", detail: "Accept the input or quote the words it rejects.", icon: "network" },
      { title: "Checked quote", detail: "A rejection counts only if the input contains those words. Otherwise it's an error.", icon: "search" },
    ],
  },
  "/how-to/server/install": {
    kind: "boundaries", caption: "Choose one supported installation and bring your own identity provider. The laptop stack is for development.",
    points: [
      { title: "Kubernetes", detail: "Use charts/ipso with an existing secret.", tool: "kubernetes" },
      { title: "Single host", detail: "Use the deployment bundle in deploy/bundle.", icon: "server" },
      { title: "External identity", detail: "Both installations require an HTTPS issuer at startup.", icon: "lock" },
    ],
  },
  "/how-to/server/local-stack": {
    kind: "join", caption: "Try the API on a laptop with a seeded tenant and a test login instead of provisioning production services.",
    pair: [
      { title: "PostgreSQL", detail: "Migrate and seed the local database.", tool: "postgresql" },
      { title: "Local issuer", detail: "Authenticate the test user.", icon: "user" },
    ],
    action: { title: "Local API", detail: "Serve the seeded tenant.", icon: "server" },
    single: { title: "Browser", detail: "Open the front end on loopback port 8080.", icon: "code" },
  },
  "/how-to/server/login": {
    kind: "sequence", caption: "Sign in without creating a separate local password. The browser session belongs to the control plane.",
    points: [
      { title: "Identity provider", detail: "Authenticate the person and return a code.", icon: "user" },
      { title: "Server callback", detail: "Validate the sign-in and exchange the code.", icon: "lock" },
      { title: "Browser session", detail: "Use the cookie only when no Authorization header is present.", icon: "check" },
    ],
  },
  "/how-to/server/github-app": {
    kind: "map", root: "A pull request changes a decision and code",
    caption: "Check the record and the implementation separately. Valid decision files do not prove the code follows them.",
    branches: [
      { title: "GitHub App", detail: "Validate changed decision files and annotate invalid records.", tool: "github" },
      { title: "CI job", detail: "Run the engine checks on the change. Require this job to enforce the result.", icon: "terminal" },
    ],
  },
  "/how-to/server/hcp-terraform-run-task": {
    kind: "join", caption: "Evaluate a run against independently signed rules so the change cannot choose its own policy.",
    pair: [
      { title: "HCP Terraform", detail: "Supply the run’s plan.", tool: "terraform" },
      { title: "Trusted build", detail: "Compile and sign a policy bundle.", icon: "lock" },
    ],
    action: { title: "Run task", detail: "Verify the bundle and evaluate the plan.", icon: "server" },
    single: { title: "Run callback", detail: "Report the result to the originating run without a tenant database.", icon: "check" },
  },
  "/explanation": {
    kind: "map", root: "What do you need to explain?",
    caption: "Follow the question from a decision to the evidence that it applied.",
    branches: [
      { title: "Why this rule?", detail: "Connect the decision to a check.", icon: "book", href: "/explanation/adr-to-edr" },
      { title: "Which files?", detail: "Trace the applicable scopes.", icon: "network", href: "/explanation/scopes" },
      { title: "What was known?", detail: "Reconstruct the evidence at a past date.", icon: "clock", href: "/explanation/bitemporality" },
    ],
  },
  "/explanation/alternatives": {
    kind: "map", root: "What must survive the next change?",
    caption: "Choose the smallest approach that preserves the information your reviewers need.",
    branches: [
      { title: "Rationale", detail: "Keep an ADR for the choice and trade-offs.", icon: "book" },
      { title: "One rule", detail: "Run the tool in a required CI job.", icon: "terminal" },
      { title: "Ownership", detail: "Link checks and owners in an EDR.", icon: "user" },
      { title: "Shared history", detail: "Add the control plane for approvals and exceptions.", icon: "server" },
    ],
  },
  "/explanation/trust": {
    kind: "boundaries", caption: "Know which system sees your data before choosing a command or sharing a search term.",
    points: [
      { title: "Local CLI", detail: "Validate records offline. An external engine is not a sandbox.", icon: "terminal" },
      { title: "Optional server", detail: "The credential determines the tenant, not a query parameter.", icon: "lock", optional: true },
      { title: "Docs site", detail: "Search stays on the docs host, separate from your repository and tenant.", icon: "search" },
    ],
  },
  "/explanation/waivers": {
    kind: "timeline", caption: "Accept one violation temporarily without switching off parent decisions or hiding it after the deadline.",
    points: [
      { title: "Before 1 Jun", detail: "The decision applies as usual.", icon: "clock" },
      { title: "1 to 30 Jun", detail: "A recorded waiver covers this decision only.", icon: "file" },
      { title: "From 1 Jul", detail: "The waiver has expired. The check applies again.", icon: "check" },
    ],
  },
};
