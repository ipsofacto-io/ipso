# Changelog

## [0.8.1](https://github.com/ipsofacto-io/ipso/compare/v0.8.0...v0.8.1) (2026-12-27)


### Bug Fixes

* **cli:** handle more forms of values in the input of model checks ([#117](https://github.com/ipsofacto-io/ipso/issues/117)) ([212c924](https://github.com/ipsofacto-io/ipso/commit/212c924fe3faf44b4eac9697497afd8ddab3143a))
* **cli:** make ipso check semgrep work without a network ([#116](https://github.com/ipsofacto-io/ipso/issues/116)) ([9aa703f](https://github.com/ipsofacto-io/ipso/commit/9aa703fa33ea1cd0cbb7742767399acd8a135b20))
* **cli:** report the version of a binary built with go install ([#115](https://github.com/ipsofacto-io/ipso/issues/115)) ([35391b8](https://github.com/ipsofacto-io/ipso/commit/35391b87af6270bf28504001f20d79b942a136f8))
* **packaging:** install ipso 0.8.0 by default ([#112](https://github.com/ipsofacto-io/ipso/issues/112)) ([85de166](https://github.com/ipsofacto-io/ipso/commit/85de16649a51de2edd68517e34bbb435ce8278b2))

## [0.8.0](https://github.com/ipsofacto-io/ipso/compare/v0.7.0...v0.8.0) (2026-12-27)


### Features

* **docs:** show nested sidebar levels and group the API reference ([#96](https://github.com/ipsofacto-io/ipso/issues/96)) ([a601b0c](https://github.com/ipsofacto-io/ipso/commit/a601b0c14b4a419825b9372c1db80555e0dbcba8))


### Bug Fixes

* **azure-pipelines:** handle full-width hashes in the task output ([#111](https://github.com/ipsofacto-io/ipso/issues/111)) ([7d13f28](https://github.com/ipsofacto-io/ipso/commit/7d13f288ab44813515a6e492887d01705afd54b6))
* **azure-pipelines:** harden the task output ([#107](https://github.com/ipsofacto-io/ipso/issues/107)) ([527ef2d](https://github.com/ipsofacto-io/ipso/commit/527ef2d84e69716340f8364f9930792ab061c6b5))
* **cli:** accept "-" as the input of ipso check ([#106](https://github.com/ipsofacto-io/ipso/issues/106)) ([b054ac1](https://github.com/ipsofacto-io/ipso/commit/b054ac1f935fde29efd64a3f83743fe3bc38fcaf))
* **cli:** handle quotes and references in the input of model checks ([#110](https://github.com/ipsofacto-io/ipso/issues/110)) ([6961370](https://github.com/ipsofacto-io/ipso/commit/69613700386035936a8d7c958168a4a77f5bd030))
* **cli:** harden model checks and ignore proxies for --llm-url ([#108](https://github.com/ipsofacto-io/ipso/issues/108)) ([c473db8](https://github.com/ipsofacto-io/ipso/commit/c473db845fd9228e2bad272ffdcbaabec9d57caa))
* **cli:** harden the output of the commands ([#109](https://github.com/ipsofacto-io/ipso/issues/109)) ([026e7ec](https://github.com/ipsofacto-io/ipso/commit/026e7ec5de1aec7a4813d2d2a4b30035ae400b5a))
* **docs-site:** center the docs layout on wide screens ([#102](https://github.com/ipsofacto-io/ipso/issues/102)) ([ff4a3ec](https://github.com/ipsofacto-io/ipso/commit/ff4a3ecb7c0d8a5181702d7705f9a3df4d04788b))

## [0.7.0](https://github.com/ipsofacto-io/ipso/compare/v0.6.0...v0.7.0) (2026-12-17)


### Features

* **docs:** add Cloudflare Workers docs site for IPSO-101 ([#83](https://github.com/ipsofacto-io/ipso/issues/83)) ([2df6283](https://github.com/ipsofacto-io/ipso/commit/2df62833f5a34880397390a5f04c8dce94cedbc2))
* **docs:** restyle docs reading and terminal blocks ([#84](https://github.com/ipsofacto-io/ipso/issues/84)) ([c79f298](https://github.com/ipsofacto-io/ipso/commit/c79f2984ed604fe24b6878a87d20cbd9112125d2))
* **premise:** accept prompt probes and add the fetch they need ([#79](https://github.com/ipsofacto-io/ipso/issues/79)) ([1adc462](https://github.com/ipsofacto-io/ipso/commit/1adc4624af9130b04fcbebe41f89395889ad8e8c))


### Bug Fixes

* **deps:** update module github.com/open-policy-agent/opa to v1.23.2 ([#91](https://github.com/ipsofacto-io/ipso/issues/91)) ([7bed663](https://github.com/ipsofacto-io/ipso/commit/7bed6635d15c04542b3ebe3376ae83abe4e1ba89))

## [0.6.0](https://github.com/ipsofacto-io/ipso/compare/v0.5.0...v0.6.0) (2026-11-26)


### Features

* add EDR 1.1 llm compiler, loopback PKCE login, and health CLI and MCP tools ([#75](https://github.com/ipsofacto-io/ipso/issues/75)) ([93afaf3](https://github.com/ipsofacto-io/ipso/commit/93afaf3809ad7c80e68fcee9677d2353c3c42724))
* add the Azure Pipelines task ([#69](https://github.com/ipsofacto-io/ipso/issues/69)) ([f83d2c5](https://github.com/ipsofacto-io/ipso/commit/f83d2c5eae25a5048bb8acb69214f4525136e65d))
* **backstage:** show decisions in force for a catalog entity ([27a4dc2](https://github.com/ipsofacto-io/ipso/commit/27a4dc2f785d355121e9980224cea88b716ed80b))
* **cli:** deliver accepted agent-edit checks into a repository ([#64](https://github.com/ipsofacto-io/ipso/issues/64)) ([5752015](https://github.com/ipsofacto-io/ipso/commit/5752015d2b4b7a67928964135790b1d101f57622))
* **cli:** export the fingerprints of one decision without the salt ([#66](https://github.com/ipsofacto-io/ipso/issues/66)) ([c59be6a](https://github.com/ipsofacto-io/ipso/commit/c59be6a7eb32ae932e27482e1c21f2cb9a14042c))
* **cli:** write the digests of the violations of a check in the verdict report ([#67](https://github.com/ipsofacto-io/ipso/issues/67)) ([0a222af](https://github.com/ipsofacto-io/ipso/commit/0a222af5bf0601e1be3c135a144e1942f1aaedca))
* **deliver:** deliver built-in template checks as a ref with no file ([#76](https://github.com/ipsofacto-io/ipso/issues/76)) ([808d563](https://github.com/ipsofacto-io/ipso/commit/808d563ea417f42896755f6af5bc2a248490f03b))
* **edr:** embed the EDR 1.0.0 schema ([#73](https://github.com/ipsofacto-io/ipso/issues/73)) ([64f72d4](https://github.com/ipsofacto-io/ipso/commit/64f72d47cc2bc76e6cbb8e069aad1c9fb808210d))
* evaluate snyk, wiz, sonarqube, and dependabot evidence ([#70](https://github.com/ipsofacto-io/ipso/issues/70)) ([e77b588](https://github.com/ipsofacto-io/ipso/commit/e77b5887bdfcd9a2037576c697ed735b6f4f2fee))
* **gitlab:** add a CI component that blocks on a violation ([#71](https://github.com/ipsofacto-io/ipso/issues/71)) ([f61d277](https://github.com/ipsofacto-io/ipso/commit/f61d277daebdb622f8ef31f0a47a6896841409ec))

## [0.5.0](https://github.com/ipsofacto-io/ipso/compare/v0.4.0...v0.5.0) (2026-11-12)


### Features

* **edr:** expose the decision renderer to other modules ([#61](https://github.com/ipsofacto-io/ipso/issues/61)) ([16812ad](https://github.com/ipsofacto-io/ipso/commit/16812ad6c0a1c347134811a95b7b706052314f81))
* expose agent-edit rule vetting to other modules ([#58](https://github.com/ipsofacto-io/ipso/issues/58)) ([ee62752](https://github.com/ipsofacto-io/ipso/commit/ee627522be5725333549476069c833eacfa49649))
* **premise:** expose the premise probe to other modules ([#60](https://github.com/ipsofacto-io/ipso/issues/60)) ([d21c375](https://github.com/ipsofacto-io/ipso/commit/d21c3756d31410a8c612252feb6cb484b80a137b))

## [0.4.0](https://github.com/ipsofacto-io/ipso/compare/v0.3.0...v0.4.0) (2026-11-02)


### Features

* **cli:** answer Claude Code hooks from local checks ([#51](https://github.com/ipsofacto-io/ipso/issues/51)) ([770d250](https://github.com/ipsofacto-io/ipso/commit/770d250c423ef1be14d2784685567d860c03332e))
* **cli:** answer Codex, Copilot, Cursor, and Kiro hooks ([#52](https://github.com/ipsofacto-io/ipso/issues/52)) ([2c3e979](https://github.com/ipsofacto-io/ipso/commit/2c3e9791857c2294edf0964eeeb7a5543529cff9))
* **cli:** check Pulumi, CloudFormation, CDK, and ARM output ([#47](https://github.com/ipsofacto-io/ipso/issues/47)) ([b5776b6](https://github.com/ipsofacto-io/ipso/commit/b5776b6694ab69e187d96e245763597784750273))
* **cli:** generate agent rules files from decisions ([#49](https://github.com/ipsofacto-io/ipso/issues/49)) ([553b9c9](https://github.com/ipsofacto-io/ipso/commit/553b9c9b1c5372d2753500f588cfa5aab043cc56))
* **cli:** render Helm charts and Kustomize directories offline ([#44](https://github.com/ipsofacto-io/ipso/issues/44)) ([d6e7dd3](https://github.com/ipsofacto-io/ipso/commit/d6e7dd31c1fb12c18ea78098fcccb28b2469a787))
* **cli:** serve decisions over a local MCP server ([#50](https://github.com/ipsofacto-io/ipso/issues/50)) ([c7ff8ad](https://github.com/ipsofacto-io/ipso/commit/c7ff8ad68d4cabdedc2afc41437524541e637644))
* expose plan evaluation to other modules ([#45](https://github.com/ipsofacto-io/ipso/issues/45)) ([5b24409](https://github.com/ipsofacto-io/ipso/commit/5b24409be7327ea8b226a8350f1dddbff5aca72b))


### Bug Fixes

* **mcp:** hold 2026-07-28 requests to the stateless rules ([#53](https://github.com/ipsofacto-io/ipso/issues/53)) ([2aee53c](https://github.com/ipsofacto-io/ipso/commit/2aee53c1b684089cd1310b6761da0338d8b1ac02))

## [0.3.0](https://github.com/ipsofacto-io/ipso/compare/v0.2.0...v0.3.0) (2026-11-01)


### Features

* **cli:** baseline existing violations with fingerprints ([#40](https://github.com/ipsofacto-io/ipso/issues/40)) ([d82d92f](https://github.com/ipsofacto-io/ipso/commit/d82d92f623d8e59f92c01ccf381b78ddd77bcceb))
* **cli:** check premises on in-force decisions ([#37](https://github.com/ipsofacto-io/ipso/issues/37)) ([39e6847](https://github.com/ipsofacto-io/ipso/commit/39e68475d662f99b9bcb5c3d3b27a9adc9b8401b))
* **cli:** evaluate ESLint checks ([#36](https://github.com/ipsofacto-io/ipso/issues/36)) ([7a49ed8](https://github.com/ipsofacto-io/ipso/commit/7a49ed89ce2ec10e1fe07c348c21b97ef7c666ea))
* **cli:** evaluate Gatekeeper checks ([#35](https://github.com/ipsofacto-io/ipso/issues/35)) ([a3f7d94](https://github.com/ipsofacto-io/ipso/commit/a3f7d9459eaabcce1179f9951dc193f1c77d7d67))
* **cli:** evaluate import-linter checks ([#32](https://github.com/ipsofacto-io/ipso/issues/32)) ([f16745d](https://github.com/ipsofacto-io/ipso/commit/f16745d4ad828beb40fe6f3af450c4c10da8f0c8))
* **cli:** evaluate Kyverno checks ([#34](https://github.com/ipsofacto-io/ipso/issues/34)) ([9e56ff0](https://github.com/ipsofacto-io/ipso/commit/9e56ff0c814cb7a3eb15e79118b18d6a1425e564))
* **cli:** verify signed policy bundles ([#38](https://github.com/ipsofacto-io/ipso/issues/38)) ([b3c5056](https://github.com/ipsofacto-io/ipso/commit/b3c5056fad20e60c8678f19d1692079ce7db345a))
* **cli:** write SARIF output and link explain to decisions ([#39](https://github.com/ipsofacto-io/ipso/issues/39)) ([c564ba9](https://github.com/ipsofacto-io/ipso/commit/c564ba9edeebdc89af3d9b9d99cf4f144a15fd8a))
* expose EDR validation to other modules ([#42](https://github.com/ipsofacto-io/ipso/issues/42)) ([fb569ad](https://github.com/ipsofacto-io/ipso/commit/fb569adeee7047da4099ac85956873dd43b2871d))

## [0.2.0](https://github.com/ipsofacto-io/ipso/compare/v0.1.1...v0.2.0) (2026-10-27)


### ⚠ BREAKING CHANGES

* rename the CLI and module to ipso ([#29](https://github.com/ipsofacto-io/ipso/issues/29))

### Features

* **cli:** compile in-force checks into the local build directory ([2816ed1](https://github.com/ipsofacto-io/ipso/commit/2816ed1ab4a6988bdfd83aaa1365808a29979f12))
* **cli:** evaluate ArchUnit checks ([#28](https://github.com/ipsofacto-io/ipso/issues/28)) ([ad3317d](https://github.com/ipsofacto-io/ipso/commit/ad3317d02658f0c6bad57d71a6c9ea1fc10cc43b))
* **cli:** evaluate dependency-cruiser checks ([#26](https://github.com/ipsofacto-io/ipso/issues/26)) ([6cb03ba](https://github.com/ipsofacto-io/ipso/commit/6cb03ba5dd5d09fef59d2ce66211c3b833e17a9a))
* **cli:** evaluate Semgrep checks ([231777d](https://github.com/ipsofacto-io/ipso/commit/231777dc0d58528b34aa5b4138fcbc6f112e3350))
* **cli:** evaluate Terraform and OpenTofu plans ([#19](https://github.com/ipsofacto-io/ipso/issues/19)) ([c6b78c1](https://github.com/ipsofacto-io/ipso/commit/c6b78c1d7b76123c7593500921b4c1745166aaf3))
* **cli:** import MADR and Nygard ADRs as EDR files ([1f3118d](https://github.com/ipsofacto-io/ipso/commit/1f3118d9943eacba7a9a33b77cb52dc79731d268))
* **compiler:** compile ArchUnit and import-linter architecture rules ([#24](https://github.com/ipsofacto-io/ipso/issues/24)) ([65b814a](https://github.com/ipsofacto-io/ipso/commit/65b814a6f3519605fbdf53c1b8769d6fbf3b55e9))
* **compiler:** compile dependency-cruiser JSON rule files ([#20](https://github.com/ipsofacto-io/ipso/issues/20)) ([1a3e4ad](https://github.com/ipsofacto-io/ipso/commit/1a3e4ad83971767b987c5ccca075a36fd0b87cbe))
* **compiler:** compile Kyverno, Gatekeeper, and ESLint checks ([#25](https://github.com/ipsofacto-io/ipso/issues/25)) ([5bfddf4](https://github.com/ipsofacto-io/ipso/commit/5bfddf4aba0792dfd803da82526bd2e85a71e928))
* **compiler:** compile OPA policies and Terraform templates ([#18](https://github.com/ipsofacto-io/ipso/issues/18)) ([2928259](https://github.com/ipsofacto-io/ipso/commit/2928259b435a707ab0ecc3d083599e959d9fc0f2))
* **compiler:** compile Semgrep rules to canonical YAML ([#21](https://github.com/ipsofacto-io/ipso/issues/21)) ([9046a02](https://github.com/ipsofacto-io/ipso/commit/9046a02288f92c1e43e06a5e6687c685d1ede7e8))
* **compiler:** evaluate CI jobs and Checkov ids offline ([#22](https://github.com/ipsofacto-io/ipso/issues/22)) ([b244b7e](https://github.com/ipsofacto-io/ipso/commit/b244b7e210cbacb0cd69a8f7a244b150c9f441ae))
* rename the CLI and module to ipso ([#29](https://github.com/ipsofacto-io/ipso/issues/29)) ([db65f7a](https://github.com/ipsofacto-io/ipso/commit/db65f7a95a9feea71125099b006c1fa071c09905))


### Bug Fixes

* **cli:** cite IPSO-19 for the unimplemented import command ([89947b8](https://github.com/ipsofacto-io/ipso/commit/89947b81aec46ab3f5c96cff30a230e076074f01))

## 0.1.1 (2026-10-21)

### Features

* **ci:** publish Level 3 provenance, cosign signatures, and a CycloneDX SBOM

## 0.1.0 (2026-10-20)

### Features

* **cli:** add offline init, check, and explain ([0737378](https://github.com/ipsofacto-io/ipso/commit/07373789f8176bb190c4a1a3fd0f032a78190c5d))
