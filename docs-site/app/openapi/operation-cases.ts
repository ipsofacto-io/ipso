import type { UseCase } from "../components/use-case/model";

/** The case that opens each operation page, by operation id. The people are the ones the home page introduces. */
export const operationCases: Record<string, UseCase> = {
  resolve: {
    situation: "Tom's pull request changes an orders file and a Terraform file. The CI job has to know which decisions apply to each.",
    problem: "The shop has forty decisions, some for one folder only. A list kept by hand in the job is out of date after a week.",
    solution: "The job sends the changed paths and gets the decisions in force for every one of them.",
    steps: [
      "Collect the paths with `git diff --name-only origin/main`.",
      "Send them with the repository and the environment. All three fields are required.",
      "Read each decision once. Every path refers to its decisions by id.",
    ],
  },
  list_decisions: {
    situation: "Tom is about to add a cache to a service and wants to know whether the team has already decided something about caches.",
    problem: "The shop has six repositories. Tom searches the one that's open, finds nothing and starts from zero.",
    solution: "One search covers the decisions in force across all of them.",
    steps: [
      "Call the operation with `q=cache`.",
      "Open a match with [Read a decision](/reference/api/get_decision).",
      "Add `valid` if you need the decisions of another date.",
    ],
  },
  get_decision: {
    situation: "A check on Emma's pull request fails and names `no-public-s3-acl`. Emma has never heard of it.",
    problem: "The decision isn't in Emma's repository, so there's no file to open. Asking around takes the afternoon.",
    solution: "The name in the check's output is enough to read the whole decision.",
    steps: [
      "Use the slug from the output as `ref`.",
      "If the answer holds more than one decision, compare them and use the `id` from then on.",
      "An empty list means that nothing in this tenant has that name.",
    ],
  },
  get_decision_health: {
    situation: "Emma releases the payments service tomorrow. A decision says that money is stored as `int64`.",
    problem: "The decision is accepted, but that says nothing about the code in production. Emma can't tell a pass from a check that never ran.",
    solution: "The health of a decision keeps the two apart: is it still valid, and does each repository comply?",
    steps: [
      "Call the operation with the slug, `repo=acme/payments` and `env=prod`.",
      "Read `validity` first. A superseded decision needs no fix in the code.",
      "Read `compliance`. `unverified` means that no result is stored, not that all is well.",
    ],
  },
  list_decisions_health: {
    situation: "Every month Kate reports how the shop follows its decisions in production.",
    problem: "Kate opens forty decisions one by one and copies their state to a table. By the last one the first has changed.",
    solution: "One call lists validity and compliance for all of them, at the same moment.",
    steps: [
      "Call the operation with `env=prod`.",
      "For the next page, pass the last `id` as `before`.",
      "Report `violated`, `stale` and `unverified` separately, because each needs a different answer.",
    ],
  },
  list_scopes: {
    situation: "Sarah wants to record an exception for the payments repository only.",
    problem: "The request takes the id of a scope, not a name. And “payments” is the name of a team's domain as well as of a repository.",
    solution: "The scope tree shows every scope with its kind and its parent.",
    steps: [
      "List the scopes and find the one with kind `repo` and the selector of the repository.",
      "Follow `parent_id` upward to make sure that it's in the right place.",
      "Use its `id` to [record the waiver](/reference/api/record_waiver).",
    ],
  },
  create_scope: {
    situation: "Emma's team keeps its ledger code in one folder of the payments repository. A new decision is meant for that folder only.",
    problem: "The tree ends at the repository. A decision placed there would also cover the rest of the code.",
    solution: "Kate, an admin, adds a scope for the folder under the repository.",
    steps: [
      "Get the repository's id from [List the scope tree](/reference/api/list_scopes).",
      "Send it as `parent_id`, with kind `path` and the folder as `selector`.",
      "Check the spelling first. A scope can't be edited, only retired and created again.",
    ],
  },
  reparent_scope: {
    situation: "The checkout repository moves from Tom's team to Emma's, which has its own domain with stricter decisions.",
    problem: "In the scope tree it's still under the old domain, so those stricter decisions don't reach it. A new scope would leave its decisions, waivers and roles behind.",
    solution: "Kate moves the existing scope. It keeps its id and everything that names it.",
    steps: [
      "Get both ids from [List the scope tree](/reference/api/list_scopes).",
      "Send the domain's id as `parent_id`.",
      "If the answer is `409`, the new parent is of the wrong kind, in another organization or below the scope itself.",
    ],
  },
  retire_scope: {
    situation: "The shop has archived an old repository. It's still in the scope tree.",
    problem: "People pick it by mistake when they record a waiver, and the waiver then covers nothing.",
    solution: "Kate retires the scope. Decisions and waivers that named it stay on record.",
    steps: [
      "Retire the scopes below it first.",
      "Find the roles bound to it with [List the role bindings](/reference/api/list_role_bindings) and revoke them.",
      "Retire the scope. A `409` means that a child or a role is still there.",
    ],
  },
  record_supersession: {
    situation: "The shop has a decision to encrypt backups. A new one says the same and adds log archives.",
    problem: "With both in force, a reviewer finds two answers and doesn't know which one counts.",
    solution: "Sarah, a decision owner, records that the new decision replaces the old one from a given moment.",
    steps: [
      "Get both ids from [List the decisions](/reference/api/list_decisions).",
      "Send them with `effective_at`, a time that lies inside the period of both.",
      "Check the result with [Trace the supersession chain](/reference/api/audit_supersessions).",
    ],
  },
  record_grandfather_period: {
    situation: "Sarah's new decision forbids public buckets. The payments repository already has nine.",
    problem: "If the check fails for all nine from day one, nobody in payments can merge anything.",
    solution: "A grandfather period says how long old violations may be accepted while the team fixes them.",
    steps: [
      "Agree on a deadline with the team. A decision has one period, and it can't be recorded twice.",
      "Send `valid_from` and `valid_until`. Without an end, the exception never expires.",
      "[Record the baseline](/reference/api/record_baseline) that says which violations are old.",
    ],
  },
  record_baseline: {
    situation: "The payments team has until autumn to fix nine old public buckets. Today Tom adds a tenth.",
    problem: "Nobody told the control plane which nine are the old ones, so it can't tell the tenth apart.",
    solution: "Sarah records their fingerprints. Everything else is new and counts.",
    steps: [
      "[Record the grandfather period](/reference/api/record_grandfather_period) first.",
      "In the repository, run `ipso baseline export` with the decision's id. It prints digests, not paths or messages.",
      "Send them with the repository. A `409` means that the period is missing or a baseline is already there.",
    ],
  },
  clear_premise_reason: {
    situation: "A decision assumes that a vendor still supports a version. The worker read another value on the vendor's page and asked for a review.",
    problem: "Sarah looks and finds that the vendor only changed the wording. The decision is right, but it stays in the review queue.",
    solution: "The clearance records that an owner looked. It doesn't change the decision.",
    steps: [
      "Compare the values in [the open reasons](/reference/api/list_premise_reasons) with the vendor's page.",
      "If the assumption still holds, send an empty object to this operation.",
      "If it doesn't, leave the reason open and propose a new decision.",
    ],
  },
  list_premise_reasons: {
    situation: "Twelve decisions of the shop rest on something a vendor published, such as a support date.",
    problem: "Nobody rereads twelve pages every week. When a date moves, the decision stays as it was and nobody knows that its reason is gone.",
    solution: "The worker checks the pages. On Monday Sarah reads only the ones that changed.",
    steps: [
      "List the open reasons, newest first.",
      "Compare `expected` with `observed`. The second comes from a public page, so treat it as plain text.",
      "Change the decision, or [clear the reason](/reference/api/clear_premise_reason) if nothing really changed.",
    ],
  },
  list_premise_hosts: {
    situation: "Sarah adds an assumption to a decision, with the address of the vendor's page. Days later it still hasn't been checked.",
    problem: "The control plane contacts only hosts that an admin allowed. Sarah can't tell whether this one is missing or the page is down.",
    solution: "Any role that reads the registry can read the list of allowed hosts.",
    steps: [
      "List the hosts and look for the one in the address.",
      "If it's missing, or `allowed` is false, ask an admin to [allow it](/reference/api/allow_premise_host).",
      "If it's there, look at the page itself.",
    ],
  },
  allow_premise_host: {
    situation: "Sarah asks Kate, an admin, to let the control plane read a vendor's support page.",
    problem: "The control plane contacts no host by default. Opening it to every address would let any decision file send it anywhere.",
    solution: "Kate allows this one host and can withdraw it later.",
    steps: [
      "Make sure that the host is public and belongs to the vendor.",
      "Send its name in lowercase with `allowed` set to true. An IP address is refused.",
      "To withdraw it, send the same name with `allowed` set to false.",
    ],
  },
  list_waivers: {
    situation: "James is asked to approve another exception for the payments repository.",
    problem: "Three may already be running there. James remembers one of them.",
    solution: "The list shows every exception that holds today, with its scope and its end.",
    steps: [
      "Call the operation without a date. It answers for now.",
      "Compare `scope_id` with the payments scope from [List the scope tree](/reference/api/list_scopes).",
      "Open the ticket in `ticket_ref` for the background. The answer leaves out the reason and the approver.",
    ],
  },
  record_waiver: {
    situation: "A partner reads export files from a bucket in the payments repository, which has to stay public until the end of June.",
    problem: "A decision says no bucket is public, so the plan fails. Switching the check off would drop it everywhere, for good.",
    solution: "Sarah, a security engineer with the decision owner role, records a waiver for the payments repository only. It ends by itself.",
    steps: [
      "Get the decision's id from [List the decisions](/reference/api/list_decisions) and the scope's id from [List the scope tree](/reference/api/list_scopes).",
      "Send both with the reason, the ticket, `valid_from` and `expires_at`, at most 90 days apart.",
      "Look for `201`. A `409` means the waiver doesn't fit the decision, for example because its scope is outside.",
    ],
  },
  list_accepted_checks: {
    situation: "On Monday James approved a check for the payments repository. On Thursday CI still doesn't run it.",
    problem: "An approval changes the control plane, not the repository. CI builds its checks from the repository.",
    solution: "Kate reads the approved checks for that repository and brings them into it.",
    steps: [
      "Call the operation with `repo=acme/payments` and save the answer.",
      "Run [`ipso deliver`](/how-to/cli/deliver) with the file and review the change.",
      "If a check has no `rego`, it was approved for an older version of its decision and needs a new review.",
    ],
  },
  create_check_fixtures: {
    situation: "James wants the control plane to draft a check for the decision that money is an `int64`.",
    problem: "A drafted rule can look right and still miss a `float64`, or stop a harmless edit. Nobody would notice before it's in use.",
    solution: "James first writes down edits to stop and edits to let through. A draft has to get all of them right.",
    steps: [
      "Write at least one edit to deny and one to allow, 50 at most.",
      "Send them for the decision. Its current version takes one set, and a second one is `409`, so include the odd cases now.",
      "Find the result in [the check queue](/reference/api/list_check_proposals).",
    ],
  },
  list_check_proposals: {
    situation: "It's Monday morning, and James reviews the checks that the control plane drafted last week.",
    problem: "A model wrote them. If they went live unread, one bad rule could stop every edit in the shop.",
    solution: "Drafts wait in a queue. Only those that passed all examples get that far.",
    steps: [
      "List the drafts, newest first.",
      "Read `rego` next to `fixtures`: what does the rule stop, and what does nobody mention?",
      "[Approve or reject](/reference/api/approve_check_proposal) each one.",
    ],
  },
  approve_check_proposal: {
    situation: "James has read a drafted check against `float64` amounts. It does what the decision says.",
    problem: "Until a person answers, the draft stays in the queue and no repository can use it.",
    solution: "James, an approver, records the answer under their own name.",
    steps: [
      "Take the ids of the decision and the draft from [the check queue](/reference/api/list_check_proposals).",
      "Send `approved` or `rejected`. There's one answer per draft, and a second is `409`.",
      "Bring an approved check into the repository with [`ipso deliver`](/how-to/cli/deliver).",
    ],
  },
  list_proposals: {
    situation: "Last week Tom's pull request replaced the message queue. The reasons are in its comments.",
    problem: "In a year nobody looks for them there. The next person sees the new queue and has no idea why the old one went.",
    solution: "The control plane drafts a decision from a merged pull request, and James reads the drafts.",
    steps: [
      "List the drafts, newest first.",
      "Open `source_url` and compare the draft with what the people wrote.",
      "[Approve or reject](/reference/api/approve_proposal) it.",
    ],
  },
  approve_proposal: {
    situation: "James reads a decision drafted from Tom's pull request. It's right about the new queue and wrong about the reason.",
    problem: "A draft written by a model isn't a decision. Approved as it is, the wrong reason would become official.",
    solution: "An approval carries the text that James wrote, not the draft.",
    steps: [
      "Correct the text, the scopes and the start date.",
      "Send `approved` with that decision. A `rejected` carries none and needs a role over the whole tenant.",
      "Look for `201`, which includes the id of the new decision. A second answer is `409`.",
    ],
  },
  list_agent_proposals: {
    situation: "Emma's coding agent can't follow a decision about retries, because a library changed. It proposes a new one.",
    problem: "An agent must not change the rules it works under. If its idea only stays in a chat, though, it's lost.",
    solution: "The proposal waits in a queue of its own until a person reads it.",
    steps: [
      "List the proposals from agents, newest first.",
      "Look at `relations`, where the server can say that a proposal repeats or contradicts an existing decision.",
      "James [approves or rejects](/reference/api/approve_agent_proposal) it.",
    ],
  },
  approve_agent_proposal: {
    situation: "A coding agent proposed to allow longer retries for one payment provider. James thinks that it's right.",
    problem: "The agent can't approve its own proposal, and its text covers every provider.",
    solution: "James approves a narrower decision, in their own words and under their own name.",
    steps: [
      "Limit the scopes to the ones that need the change. James's role has to cover all of them.",
      "Send `approved` with the decision. A `rejected` carries none and needs a role over the whole tenant.",
      "Look for `201`. A second answer to the same proposal is `409`.",
    ],
  },
  list_human_proposals: {
    situation: "Tom proposed a decision about log formats two weeks ago and asks James what happened to it.",
    problem: "The proposal came up in a meeting, and then in a chat. James isn't sure that it was ever written down.",
    solution: "Every proposal written by a person stays in this queue until someone answers it.",
    steps: [
      "List the proposals, newest first.",
      "Find Tom's by its text or by `principal_id`.",
      "[Approve or reject](/reference/api/approve_human_proposal) it, so Tom gets an answer.",
    ],
  },
  create_human_proposal: {
    situation: "After an incident Tom wants a rule: every outgoing call has a timeout.",
    problem: "Tom says so in the review of the incident, and everyone agrees. A month later there's a new service without timeouts.",
    solution: "Tom proposes a decision, and someone who may approve it finds it in the queue.",
    steps: [
      "Send `title`, `statement` and the scopes it's meant for. Add the incident as `context`.",
      "Leave out `approve_now`. It works only for people who may approve in all those scopes.",
      "James finds it with [List the human proposals](/reference/api/list_human_proposals).",
    ],
  },
  approve_human_proposal: {
    situation: "Tom's proposal says that every outgoing call has a timeout. James agrees, except for the nightly report.",
    problem: "If James just says yes in a chat, the proposal stays pending and nothing is in force.",
    solution: "James approves a version that names the exception.",
    steps: [
      "Take the id from [the queue](/reference/api/list_human_proposals).",
      "Send `approved` with the corrected decision. A `rejected` carries none and needs a role over the whole tenant.",
      "Look for `201`. From its start date on, the decision applies.",
    ],
  },
  analyze_verifiability: {
    situation: "Tom writes a decision: “Services should answer reasonably fast.”",
    problem: "Everyone agrees with it and nobody can check it. In six months two people will read it in two ways.",
    solution: "The analysis tells Tom which words are vague and what a check could look like.",
    steps: [
      "Send the title and the statement. Nothing is stored.",
      "Read `classification` and `suggestions`, then rewrite the sentence, for example with a limit in milliseconds.",
      "Send it again. When it can be checked, [propose the decision](/reference/api/create_human_proposal).",
    ],
  },
  audit_decisions: {
    situation: "An auditor asks Sarah which decisions applied to the payments repository on 1 April.",
    problem: "Since then two decisions have been replaced. Today's list would be the wrong answer, and so would a list from memory.",
    solution: "Sarah, who has the auditor role, asks for the decisions of that date.",
    steps: [
      "Send the repository and 1 April as `valid`.",
      "Set `known` to today for what we know now, or to 1 April for what the team knew then.",
      "If the two differ, [compare the records](/reference/api/audit_beliefs).",
    ],
  },
  audit_beliefs: {
    situation: "In June Sarah gave an auditor a list of decisions for 1 April. In December the same question gives a different list.",
    problem: "It looks as if someone changed the past. Sarah has to show what was added, and when.",
    solution: "This operation compares what the registry knew at two moments about the same day.",
    steps: [
      "Send the repository and 1 April as `valid`.",
      "Use the date of the first report as `then` and today as `now`.",
      "Read `added`, `removed` and `changed`. Each one explains a line that's different.",
    ],
  },
  audit_merges: {
    situation: "An incident goes back to a pull request that was merged in June. Sarah has to say whether it followed the rules.",
    problem: "The rules have changed since June. Checking the old commit against today's decisions proves nothing.",
    solution: "The answer holds the decisions in force at the merge and the results stored for that commit.",
    steps: [
      "Send the repository, the commit as `sha` and the time of the merge as `at`.",
      "Read `decisions` for what applied and `verdicts` for what the checks said.",
      "If `verdicts` is null, no result was stored. That doesn't mean that the checks passed.",
    ],
  },
  audit_supersessions: {
    situation: "An auditor has a printed decision from March about backups. The registry shows another one.",
    problem: "Sarah knows that it was replaced, perhaps twice. The auditor wants to see each step.",
    solution: "The chain lists every replacement before and after a decision.",
    steps: [
      "Find the id of the March decision with [the decisions of a date](/reference/api/audit_decisions).",
      "Send it with today as `known`.",
      "Follow `links` from one decision to the next, and read the text of each in `versions`.",
    ],
  },
  audit_waivers: {
    situation: "The exception for a partner's bucket ends in ten days. The partner still reads from it.",
    problem: "If nobody looks, the payments team finds out from a failed check on the morning after.",
    solution: "Every Monday Sarah lists the exceptions that end within 14 days.",
    steps: [
      "Call the operation with the current time as `now` and as `known`.",
      "Ask the owners whether the fix is done. The first ones to end are at the top.",
      "If one needs more time, [record a new waiver](/reference/api/record_waiver).",
    ],
  },
  list_verdicts: {
    situation: "James asks which checks failed in the payments repository this week.",
    problem: "The answer is spread over dozens of CI logs, and some of them are already deleted.",
    solution: "CI uploads its results, so James reads them in one place.",
    steps: [
      "Call the operation with `repo=acme/payments`.",
      "Read `result` for what the run reported, then `waiver` and `baseline` for known exceptions.",
      "Open `run_url` to see the job itself.",
    ],
  },
  upload_verdicts: {
    situation: "Kate wants the results of every check in the control plane. The checks run in GitHub Actions.",
    problem: "A shared password in six repositories would let any of them report for another. A log is no good either: it holds the plan's values.",
    solution: "The job proves who it is with GitHub's own token and sends counts and hashes only.",
    steps: [
      "Run the check with `--report` and `--sarif`.",
      "Ask GitHub for a token for the control plane's CI audience.",
      "Send the report and the SHA-256 of the SARIF file. `201` means stored, `200` means it was there already.",
    ],
  },
  upload_live_verdicts: {
    situation: "The plan for a bucket passed in CI. Later someone makes the bucket public by hand, in the cloud console.",
    problem: "No pull request, no CI run, no check. The last result on record still says pass.",
    solution: "Kate runs an agent that checks what's really there and signs what it reports.",
    steps: [
      "[Register the agent's key](/reference/api/register_agent_pin) for one repository and environment.",
      "Let the agent sign and send its report. It can't report for any other environment.",
      "Compare `latest_live` with `latest_change` in [the decision's health](/reference/api/get_decision_health).",
    ],
  },
  list_advisory_verdicts: {
    situation: "The shop lets a model comment on pull requests where no rule fits. James wants to know whether its comments are any good.",
    problem: "They're spread over a hundred pull requests. James remembers the two bad ones.",
    solution: "All of its answers are stored, and none of them blocks a merge.",
    steps: [
      "Call the operation with one `decision`.",
      "Filter by `assessment=deviates` and compare `cited` and `reason` with the change.",
      "If the comments are mostly right, consider a [model check](/how-to/cli/llm-checks) that can block.",
    ],
  },
  list_freshness_policies: {
    situation: "A decision shows as `stale` for production and as compliant for the test environment. Emma asks Kate why.",
    problem: "Both have a passing result from the same day. Emma suspects a bug.",
    solution: "Each environment has its own limit for how old a result may be.",
    steps: [
      "List the limits.",
      "Compare `max_age_days` for the two environments with the date of the result.",
      "If the limit is wrong, Kate can [change it](/reference/api/set_freshness_policy). If not, run the check again.",
    ],
  },
  set_freshness_policy: {
    situation: "The check on the production network last ran five months ago. It passed, so the overview is green.",
    problem: "A lot has changed since then. The green says something about July and nothing about today.",
    solution: "Kate, an admin, sets how many days a result counts in production.",
    steps: [
      "Look at the current limits with [List the freshness policies](/reference/api/list_freshness_policies).",
      "Send `env` and `max_age_days`, for example 30 for production.",
      "Older results now show as `stale`. Run those checks again.",
    ],
  },
  get_llm_policy: {
    situation: "Sarah reads that ipso can use a model and wants to know whether the shop's text goes to one.",
    problem: "The answer depends on settings that an admin made, perhaps a year ago. Nobody is sure.",
    solution: "The policy lists every use of a model and whether it's allowed.",
    steps: [
      "Read the policy. Any role that reads the registry can do that.",
      "Look at each `allow_` field and at the repositories in `advisory_repositories`.",
      "If one should be off, ask an admin to [change it](/reference/api/set_llm_policy).",
    ],
  },
  set_llm_policy: {
    situation: "Emma wants a model to check the messages that customers see. Sarah agrees to that one use, and to no other.",
    problem: "Model checks need permission first. One switch for everything would allow more than Sarah approved.",
    solution: "Each use has its own setting, so Kate, an admin, allows only that one.",
    steps: [
      "Read [the current policy](/reference/api/get_llm_policy), so nothing changes by accident.",
      "Send it back with `allow_check_eval` set to true and the rest as it was.",
      "Read it again to confirm.",
    ],
  },
  evaluate_llm_check: {
    situation: "Emma's check asks a model whether a customer message names an internal system. CI has no key for a model.",
    problem: "A key in every repository would be hard to replace, and nobody would know what was sent where.",
    solution: "The control plane calls the model that Kate configured. `ipso check llm` uses this operation.",
    steps: [
      "Ask an admin to [allow model checks](/reference/api/set_llm_policy).",
      "Send the question as `rubric`, the kind of input as `target` and the text as `redacted_input`.",
      "Trust a rejection only with its quote. If the quote isn't in the text, the answer is an error.",
    ],
  },
  list_agent_pins: {
    situation: "Kate replaces the server that checks production every night and wants to know which keys are still accepted.",
    problem: "The old server's key would keep working after the server is gone.",
    solution: "The list shows every key with its repository and environment.",
    steps: [
      "List the keys. Only an admin can.",
      "Match `name` and `pin_sha256` with the servers that are really running.",
      "[Revoke](/reference/api/revoke_agent_pin) the ones that aren't.",
    ],
  },
  register_agent_pin: {
    situation: "Kate sets up a nightly check of the production network and wants its results in the control plane.",
    problem: "Anyone who can reach the control plane could send a report that says all is well.",
    solution: "The control plane accepts live reports only if a registered key signed them.",
    steps: [
      "Create an Ed25519 or P-256 key pair on the server that runs the check. The private key stays there.",
      "Send the public key with a name, one repository and one environment.",
      "Use one key per environment, so you can revoke one without the others.",
    ],
  },
  revoke_agent_pin: {
    situation: "A server that checks the test environment is stolen, together with its key.",
    problem: "Whoever has the key can report that everything in that environment is fine.",
    solution: "Kate revokes the key, and the control plane stops accepting its reports.",
    steps: [
      "Find the key by name with [List the agent pins](/reference/api/list_agent_pins).",
      "Send its `id`. `204` means that it's revoked.",
      "Create a new key on the replacement and [register it](/reference/api/register_agent_pin).",
    ],
  },
  start_export: {
    situation: "The shop moves its control plane to another host. Kate needs everything in it: decisions, waivers, people and history.",
    problem: "Copying the database needs access that Kate doesn't have, and an unprotected copy on a laptop would be a risk.",
    solution: "Kate, an admin, asks for an export that only the owner of one key can open.",
    steps: [
      "Create a key pair with `age-keygen -pq` and keep the private key safe. A key made without `-pq` is refused.",
      "Send the public key as `recipient`. The answer is `202`, because the export takes a while.",
      "[Read its state](/reference/api/get_export) until it's `ready`, then [download it](/reference/api/download_export).",
    ],
  },
  get_export: {
    situation: "Kate asked for an export ten minutes ago and wants a script to download it when it's done.",
    problem: "A download that starts too early fails, and a fixed waiting time is either too short or too long.",
    solution: "The state of the export says when it's ready.",
    steps: [
      "Use the `id` from [the request](/reference/api/start_export).",
      "Read `state` once a minute until it's `ready` or `failed`.",
      "Keep `sha256` to check the file after the download.",
    ],
  },
  download_export: {
    situation: "The export is ready, and Kate downloads it for the move to another host.",
    problem: "The connection drops halfway. A cut file looks like a whole one until somebody needs it.",
    solution: "The file is encrypted and sealed, so a cut one can't be opened.",
    steps: [
      "Download it within 24 hours after it's ready. Then it's deleted.",
      "Compare its size and SHA-256 with [the export's state](/reference/api/get_export).",
      "Open it with `age` and the private key. If that fails, download it again.",
    ],
  },
  current_export: {
    situation: "Kate asked for an export yesterday evening and closed the browser. The script didn't save the id.",
    problem: "A new request is refused with `409` while one is still running, and Kate can't look up the old one without its id.",
    solution: "A tenant has one current export at a time, and this operation finds it.",
    steps: [
      "Call the operation. It takes no input.",
      "If `state` is `ready`, use the `id` to [download it](/reference/api/download_export).",
      "A `404` means that there's none, so [ask for one](/reference/api/start_export).",
    ],
  },
  list_invitations: {
    situation: "Tom starts on Monday and says that the invitation never arrived. Kate is sure that it was sent.",
    problem: "Kate could just send another one. Then two links work, and one of them is in the wrong inbox.",
    solution: "The list shows which invitations are still open, for whom and until when.",
    steps: [
      "List the invitations and look for Tom's name.",
      "If it's there, [revoke it](/reference/api/revoke_invitation) and [create a new one](/reference/api/create_invitation). The link can't be shown again.",
      "If it isn't, it was used, was revoked or has expired.",
    ],
  },
  create_invitation: {
    situation: "Tom joins the shop on Monday and needs to read decisions and propose new ones.",
    problem: "A shared account would hide who did what. A new password would be one more to manage.",
    solution: "Kate creates a link for Tom. With it Tom signs in once through the company's identity provider and gets one role.",
    steps: [
      "Send Tom's name and the role `contributor`.",
      "Copy `url` at once. The control plane doesn't keep the link.",
      "Give it to Tom over a channel you trust. It works once, for seven days.",
    ],
  },
  revoke_invitation: {
    situation: "Kate pastes Tom's invitation link into the wrong chat. Forty people are in it.",
    problem: "The first one to use the link gets Tom's role, for seven days from now.",
    solution: "Kate revokes the invitation, and the link stops working.",
    steps: [
      "Find it with [List the invitations](/reference/api/list_invitations).",
      "Send its `id`. `204` means that it's revoked.",
      "A `404` means that it's no longer open. If someone used it, check [the role bindings](/reference/api/list_role_bindings).",
    ],
  },
  erase_principal_name: {
    situation: "A colleague has left the shop and asks for their name to be deleted. They approved decisions for three years.",
    problem: "Deleting the person would leave approvals from nobody, and the history would no longer add up.",
    solution: "Kate erases the name. The approvals stay, linked to an id.",
    steps: [
      "Find an approval you know is theirs in [the audit log](/reference/api/read_audit_log) and copy the id in `principal`.",
      "Send the request without a body. Their open sessions end.",
      "A `409` can mean that they're the only admin left. Grant that role to someone else first.",
    ],
  },
  list_role_bindings: {
    situation: "Sarah has to confirm twice a year who may approve decisions in the shop.",
    problem: "People change teams and keep their old roles. Nobody remembers who has which one.",
    solution: "Kate, an admin, lists every role with the person and the scope it covers.",
    steps: [
      "List the bindings and keep those with `approver` or `decision-owner`.",
      "A `scope_id` of null means that the role covers the whole tenant. Ask whether it should.",
      "[Revoke](/reference/api/revoke_role_binding) what's no longer needed.",
    ],
  },
  grant_role_binding: {
    situation: "James goes on leave for a month. Emma takes over the approvals for the payments repository.",
    problem: "Sharing James's account would put the wrong name on every approval. A role for the whole shop would be too much.",
    solution: "Kate gives Emma the approver role for the payments scope only.",
    steps: [
      "Get the scope's id from [List the scope tree](/reference/api/list_scopes).",
      "Send Emma's `principal_id`, the role `approver` and the `scope_id`.",
      "When James is back, [revoke it](/reference/api/revoke_role_binding). A role has no end date.",
    ],
  },
  revoke_role_binding: {
    situation: "James is back from leave. Emma can still approve decisions for the payments repository.",
    problem: "Nobody thinks of it, because nothing is broken. A year later half the shop can approve.",
    solution: "Kate takes back the one role that Emma got for that month. Emma's other roles stay.",
    steps: [
      "Find it with [List the role bindings](/reference/api/list_role_bindings).",
      "Send its `id`. `204` means that it's revoked.",
      "A `409` means that it's the last admin of the tenant, so it stays.",
    ],
  },
  read_audit_log: {
    situation: "An auditor asks Sarah to prove that nobody removed an entry from the log of approvals.",
    problem: "A list on a screen proves nothing. Whoever runs the database could have edited it.",
    solution: "Each entry contains the hash of the one before it, so a gap or a change shows.",
    steps: [
      "Read the log and keep a copy outside the control plane.",
      "Next time, pass the last `seq` as `after` to get only what's new.",
      "Recompute the hashes. Each `prev` has to match the `hash` of the line before.",
    ],
  },
};
