# ipso docs site

Source for `docs.ipsoplatform.io`. Headless Fumadocs (`fumadocs-core` and `fumadocs-mdx`) on React Router and Vite, rendered by a Cloudflare Worker. Styling is the pinned ipso brand kit and plain CSS.

## Commands

From this directory, with Node 24 or newer:

```sh
npm ci
npm run sync
npm run openapi
npm run content-index
npm run typecheck
npm test
npm run licenses
npm run build
npm run dev
```

`npm run sync` copies pinned commits of `edr-spec` and `ipso-server`, and the working tree of `../docs`, into `content/synced/` and the reference pages. `npm run sync:check` fails when those files drift. Set `IPSO_EDR_SPEC_DIR` and `IPSO_SERVER_DIR` when the checkouts are not siblings of this repository.

`npm run build` runs the check, the OpenAPI model, and the content index before the Worker bundle.

## Every page starts from a day at work

Each page opens with a person who has a concrete problem. The home page introduces them: Tom (backend developer), Emma (payments developer), Kate (platform engineer), Sarah (security engineer) and James (staff engineer), who work at one invented online shop. The playground and the local sandboxes use the same people. A coding agent and CI can act too.

| Page | Chapters | Where the case goes |
| --- | --- | --- |
| Tutorial | Context, Problem, What you will do, Before you start, Steps, Check the result, Next | In the first two chapters and in the steps |
| How-to | Context, Problem, Before you start, Solution, Check the result, Limits, Next | In the first two chapters, then in a short walkthrough at the start of Solution (`### 1. Tom: ...`). Tables and options follow |
| Explanation | Context, Problem, Proposed solution, How it works, Limits, Next | In the first two chapters and through How it works |
| Reference | When you need this, then the lookup | In the first chapter only: Situation, Problem, Solution and Steps, about 120 words |

- **Context** names the person, their job, the moment and what set it off. **Problem** says how it goes wrong without ipso. Each one is a short paragraph or two.
- The case has to match what the product does. If it doesn't, change the case.
- Keep the limits, options and warnings of the page. A sentence that only describes the feature belongs at the start of Solution.
- Show output only if it comes from a real run. For a hosted service, describe in words what it shows.
- Don't use he or she for the people, don't name real companies and don't claim that a story happened.

A reference page in `docs/` holds its own case. The cases of copied and generated pages are in this directory: [pages.ts](app/components/use-case/pages.ts) for the EDR pages and the API index, by URL, and [operation-cases.ts](app/openapi/operation-cases.ts) for the API operations, by operation ID. A new operation needs one, or the tests fail.

Give each page of `docs/` a `description` in `scripts/sync-sources.ts`. Search results, link previews and `/llms.txt` show it. Without one they show the first paragraph, which is now the start of a story.

## Commands in the pages

`node scripts/run-commands.mjs` runs the commands of the pages in a new Git repository per page and compares their output. It builds `ipso` first, unless `IPSO_BIN` has the path of one. The commands get an empty home folder and no other environment variables. A tutorial has to run at least one command. Marks after the language of a code fence say what to do. Readers don't see them.

| Mark | Meaning |
| --- | --- |
| `bash run` | Run the block. It has to exit with `0` |
| `bash run exit=1` | Run the block. It has to exit with `1` |
| `bash run output=none` | Run the block. It has to print nothing |
| `text output` | Exactly what the block before it printed |
| `rego file=policy/x.rego` | Write the block to this file |

Files that a page uses without showing them are in `fixtures/`, in a folder with the page's URL. Commands that need another tool, such as Helm or Semgrep, have no mark. Run those by hand in the [local sandbox images](https://github.com/ipsofacto-io/examples/tree/main/sandbox) and copy their output.

## Diagrams on the site

Every HTML page in the sitemap needs a diagram that explains a relationship and what the reader gains from it. Use a sequence for order, a fork for outcomes, a join for inputs, a timeline for dates, boundaries for isolation or a map for related choices. Include the outcome in the caption or surrounding prose. Check both themes at 736 and 288 px of content with scripts disabled.

For site-only figures, add the canonical URL to [guides.ts](app/components/diagrams/guides.ts) or [reference.ts](app/components/diagrams/reference.ts). Do not edit generated MDX. The page loader gives a synced guide image precedence over a site supplement. Use the local official mark beside each named tool and record its provenance in [Tool artwork](TOOL-ARTWORK.md).

For each new API operation, add a concise input and benefit under its exact operation ID in [operation-purpose.ts](app/openapi/operation-purpose.ts). The method, path and success responses come from the pinned API. Review the figure if an operation gains another outcome. The smoke check reports URLs missing an illustrated explanation in the initial HTML.

## Diagrams in shared guides

Edit the original guide in `docs/` of its source repository. Reference the wide SVG with `![Description of the relationship](diagrams/name.svg)` and keep `diagrams/name-narrow.svg` beside it. Provide a caption in prose for readers who cannot see the image. Use self-contained SVGs with no scripts, embedded HTML or external resources.

Register the exact `diagram` name on the guide in `scripts/sync-sources.ts`. Sync reads both layouts from the same source as the guide, preserves the original Markdown mirror and serves the images locally under `/diagrams/<repository>/`. The site selects the narrow layout on phones. Server images retain the server license and revision notice. A pin that predates the figure does not import it. Update the pin only after verifying the public revision includes the guide and both layouts.

The CI figure uses the Semgrep project icon to identify `ipso check semgrep`. The name and logo belong to Semgrep. Their use does not imply endorsement.

## What is not in this directory

`wrangler.jsonc` configures the Worker and its custom domain, `docs.ipsoplatform.io`. A green push to `main`, a green push to `main` of `ipsofacto-io/examples`, and a `workflow_dispatch` from `main` wait until every started check on the `ipso` commit has passed, rebuild the site and deploy `ipso-docs` from `.github/workflows/docs-deploy.yml`. An `examples` dispatch passes the vetted commit, and the deploy checks that commit out. A push to `main` of this repository checks `examples` out at `main`. The job uses the `cloudflare-docs` environment, which accepts deployments from `main` only and holds `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The token can edit Worker `ipso-docs` and cannot publish another Worker. The host stays behind Cloudflare Access until a separate change lifts that gate. The public site must serve the reviewed HTML without third-party script injection.

Search is an Orama index built into the Worker at `/api/search`. `Accept: text/markdown` returns the page as Markdown. `/llms.txt` and `/llms-full.txt` are the agent indexes. `/.well-known/search?q=quickstart` returns bounded Markdown results with canonical sources. `/sitemap.xml` lists published pages. There is no ask-an-LLM route.

## Publication checks

Write public guides and API descriptions as standalone instructions. Keep private references out of page titles, prose, metadata and examples. The frozen EDR v0.2 and v1.0 editions are attributed adaptations, with their requirements preserved. Edit upstream files before updating pins. Never edit generated pages by hand.

After the build, run `node scripts/publication.mjs` and `npm run smoke` to check inputs, indexes, bundles, discovery routes and both representations of each page.
