# ipso docs site

Source for `docs.ipsoplatform.io`. Headless Fumadocs (`fumadocs-core` and `fumadocs-mdx`) on React Router and Vite, rendered by a Cloudflare Worker. Styling is the pinned ipso brand kit and plain CSS. The stack is ADR-0186 and ADR-0187.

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

## What is not in this directory

`wrangler.jsonc` here publishes the script and attaches `docs.ipsoplatform.io`. That deploy is a separate approval, and `workers_dev` is false. OpenTofu in ipso-ops does not upload the script and does not attach the hostname. Rocket Loader, email obfuscation, RUM, and Zaraz for this host are confirmed outside that stack before the hostname is treated as public.

Search is an Orama index built into the Worker at `/api/search`. `Accept: text/markdown` returns the page as Markdown. `/llms.txt` and `/llms-full.txt` are the agent indexes. There is no ask-an-LLM route.
