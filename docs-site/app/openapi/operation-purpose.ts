export const operationPurpose: Record<string, { input: string; benefit: string }> = {
  resolve: {
    input: "Repository, environment and changed paths",
    benefit: "See which decisions apply to each file before you run checks on a change.",
  },
  list_decisions: {
    input: "Search terms and time filters",
    benefit: "Find decisions by a phrase or tag without sorting through earlier versions.",
  },
  get_decision: {
    input: "Decision ID or slug",
    benefit: "Compare matches when several decisions share a slug, then use the ID you need.",
  },
  list_scopes: {
    input: "Registry snapshot time",
    benefit: "Trace a repository back through its parent scopes as they appeared at the time.",
  },
  create_scope: {
    input: "Scope kind, selector and optional parent",
    benefit: "Give a decision a specific target, such as one directory within a repository.",
  },
  reparent_scope: {
    input: "Scope and new parent IDs",
    benefit: "Move a scope without rewriting its decisions, waivers or role bindings.",
  },
  retire_scope: {
    input: "Unused scope ID",
    benefit: "Remove an obsolete scope from the tree while keeping its decisions and waivers.",
  },
  record_supersession: {
    input: "Decision IDs and effective time",
    benefit: "End the old decision when its replacement takes effect so reviewers can trace the change.",
  },
  record_grandfather_period: {
    input: "Decision, start and optional deadline",
    benefit: "Define when existing violations can qualify for an exception under a repository baseline.",
  },
  record_baseline: {
    input: "Decision, repository and violation fingerprints",
    benefit: "Distinguish existing violations from new ones without storing file paths or messages.",
  },
  clear_premise_reason: {
    input: "Decision and premise IDs",
    benefit: "Mark a flagged premise as reviewed without changing the decision itself.",
  },
  list_waivers: {
    input: "Effective time and registry snapshot",
    benefit: "Check which scopes had exceptions on a given date and when those exceptions expire.",
  },
  record_waiver: {
    input: "Decision, scope, reason and dates",
    benefit: "Allow an exception for one scope for up to 90 days without changing the decision.",
  },
  list_premise_reasons: {
    input: "Review queue page size and cursor",
    benefit: "Inspect the evidence that triggered each alert before deciding whether to clear it.",
  },
  list_premise_hosts: {
    input: "Host list page size and cursor",
    benefit: "Distinguish sources probes may contact from those that lost permission.",
  },
  allow_premise_host: {
    input: "Hostname and permission setting",
    benefit: "Control which sources probes may contact without changing the premises that reference them.",
  },
  list_proposals: {
    input: "Proposal page size and cursor",
    benefit: "Follow a proposal back to the merged pull request to check its original context.",
  },
  approve_proposal: {
    input: "Proposal ID and review outcome",
    benefit: "Turn a merged change into a decision in your own words, or reject the suggestion.",
  },
  list_agent_proposals: {
    input: "Agent proposal page size and cursor",
    benefit: "Review agent suggestions alongside any flagged overlaps or conflicts with decisions already in force.",
  },
  approve_agent_proposal: {
    input: "Agent proposal ID and outcome",
    benefit: "Choose the wording and scope of an accepted suggestion or reject it without creating a decision.",
  },
  approve_check_proposal: {
    input: "Decision, check proposal and outcome",
    benefit: "Resolve a draft check without changing the decision or building a new bundle.",
  },
  create_check_fixtures: {
    input: "Allowed and denied example edits",
    benefit: "Show which edits a draft check should catch and which it should leave alone.",
  },
  list_check_proposals: {
    input: "Check proposal page size and cursor",
    benefit: "Compare each draft rule with the examples it passed before you approve it.",
  },
  list_accepted_checks: {
    input: "Repository owner and name",
    benefit: "Spot checks approved for a different decision version before adding them to the repository.",
  },
  audit_decisions: {
    input: "Repository, effective time and snapshot time",
    benefit: "Reconstruct which decisions applied to a change using only records available at the chosen cutoff.",
  },
  audit_beliefs: {
    input: "Repository, effective time and two snapshots",
    benefit: "See how later entries changed which decisions the registry shows for a past date.",
  },
  audit_merges: {
    input: "Repository, merge commit and time",
    benefit: "Compare merge requirements with recorded checks without mistaking a missing upload for a pass.",
  },
  audit_supersessions: {
    input: "Decision ID and snapshot time",
    benefit: "Find what came before and after a decision and when each replacement took effect.",
  },
  audit_waivers: {
    input: "Window start and snapshot time",
    benefit: "Prioritize follow-up tickets for exceptions expiring in the next 14 days.",
  },
  list_advisory_verdicts: {
    input: "Pull request and assessment filters",
    benefit: "Review cited lines and reasons for a possible deviation without treating it as a merge blocker.",
  },
  list_verdicts: {
    input: "Repository and decision filters",
    benefit: "Compare the original check result with any applicable waiver or baseline.",
  },
  upload_verdicts: {
    input: "Check, report and optional SARIF digest",
    benefit: "Link results to the run and commit while keeping violation messages on the runner.",
  },
  create_invitation: {
    input: "Invitee name and role",
    benefit: "Give someone a single-use link that assigns their role when they first sign in.",
  },
  list_invitations: {
    input: "Invitation page size and cursor",
    benefit: "See who still has an unused invitation and how long they have to accept.",
  },
  revoke_invitation: {
    input: "Open invitation ID",
    benefit: "Invalidate a lost or misdirected link before anyone uses it to sign in.",
  },
  erase_principal_name: {
    input: "Person’s principal ID",
    benefit: "Replace a person’s display name and close open sessions while preserving their ID and roles.",
  },
  grant_role_binding: {
    input: "Principal, role and optional scope",
    benefit: "Give someone responsibility for one scope when their role does not require tenant-wide access.",
  },
  list_role_bindings: {
    input: "Role binding page size and cursor",
    benefit: "Identify which grants cover the whole tenant and which apply to individual scopes.",
  },
  revoke_role_binding: {
    input: "Role binding ID",
    benefit: "Remove one obsolete grant while leaving the principal’s other role assignments intact.",
  },
  start_export: {
    input: "Recipient’s public key",
    benefit: "Request an encrypted copy of tenant data for a later restore without waiting for the archive.",
  },
  current_export: {
    input: "Authenticated admin context",
    benefit: "Resume tracking an export after reloading the page, even without its ID.",
  },
  get_export: {
    input: "Export ID",
    benefit: "Check when the archive is ready and get its size and digest to verify the download.",
  },
  download_export: {
    input: "Ready export ID",
    benefit: "Save the encrypted archive for a later restore before the server deletes its copy.",
  },
  read_audit_log: {
    input: "Last saved sequence number",
    benefit: "Resume reading from your last entry and verify that the next page continues the chain.",
  },
  analyze_verifiability: {
    input: "Draft title and statement",
    benefit: "Spot vague wording and consider suggested checks before submitting a decision for review.",
  },
  evaluate_llm_check: {
    input: "Target, rubric and redacted excerpt",
    benefit: "Check each finding against the exact words it quotes from your redacted excerpt.",
  },
  list_decisions_health: {
    input: "Search, repository and environment filters",
    benefit: "Distinguish decisions that need review from scopes where checks found violations.",
  },
  get_decision_health: {
    input: "Decision ID or slug",
    benefit: "Spot stale or missing evidence by comparing checks on proposed changes with checks on live infrastructure.",
  },
  list_human_proposals: {
    input: "Human proposal page size and cursor",
    benefit: "Find a teammate’s pending draft and read what they submitted before reviewing it.",
  },
  create_human_proposal: {
    input: "Title, statement and target scopes",
    benefit: "Submit a draft for review or approve it immediately if your permissions cover every scope.",
  },
  approve_human_proposal: {
    input: "Proposal ID and review outcome",
    benefit: "Record your review and link an accepted draft to the first version of its decision.",
  },
  get_llm_policy: {
    input: "Authenticated tenant context",
    benefit: "Check which repositories may send pull request changes to a model for advisory review.",
  },
  set_llm_policy: {
    input: "Model permissions and advisory repositories",
    benefit: "Enable drafting help without also enabling model evaluation of checks or pull request changes.",
  },
  list_freshness_policies: {
    input: "Authenticated tenant context",
    benefit: "Compare how long check results count as fresh by default across environments.",
  },
  set_freshness_policy: {
    input: "Environment and maximum age in days",
    benefit: "Require more recent evidence by default in production than in a test environment.",
  },
  list_agent_pins: {
    input: "Authenticated tenant context",
    benefit: "Match each registered key fingerprint to the repository and environment it can report on.",
  },
  register_agent_pin: {
    input: "Name, public key, repository and environment",
    benefit: "Limit signed uploads from an agent to one repository and environment.",
  },
  revoke_agent_pin: {
    input: "Agent pin ID",
    benefit: "Stop accepting live reports under an old pin after replacing an agent’s key.",
  },
  upload_live_verdicts: {
    input: "Signed infrastructure drift report",
    benefit: "Compare checks on running infrastructure with results from proposed changes to the same environment.",
  },
};
