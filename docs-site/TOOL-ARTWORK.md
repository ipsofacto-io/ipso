# Tool artwork for documentation diagrams

Use the local SVGs in [public/tools](public/tools/) on light backgrounds with a visible product name beside each mark. Preserve the aspect ratio, colors and clear space. These marks identify the projects, not an affiliation or endorsement. Source links are for review, not runtime requests.

The files retain the original geometry. Where needed, the imports convert CSS to SVG presentation attributes and omit editor metadata and external document type declarations. The only resource references are local SVG fragments. Use separate images so that IDs remain scoped to each file.

## Sources and usage

An upstream download is not a trademark license. Check the restrictions below before publishing, particularly for GitLab, Azure Pipelines and PostgreSQL.

- `terraform.svg`: [Terraform color icon, 24 px](https://github.com/hashicorp/design-system/blob/329ce151fb2cef87429bfa159d1e0a56d07d7d49/packages/flight-icons/svg/terraform-color-24.svg) from HashiCorp Flight. Copyright (c) 2021 HashiCorp, Inc. [MPL 2.0](https://github.com/hashicorp/design-system/blob/329ce151fb2cef87429bfa159d1e0a56d07d7d49/packages/flight-icons/LICENSE.md).
- `opentofu.svg`: [OpenTofu transparent symbol for light backgrounds](https://github.com/opentofu/brand-artifacts/blob/589e4111bcf8de39fae9dfb2b8659f7f5373a92b/symbol-only/transparent/SVG/on-light.svg). Copyright (c) The OpenTofu Authors. [MPL 2.0 and Linux Foundation trademark policy](https://github.com/opentofu/brand-artifacts/blob/589e4111bcf8de39fae9dfb2b8659f7f5373a92b/LICENSE).
- `github.svg`: [GitHub mark, 24 px](https://github.com/primer/octicons/blob/29e4a4b83fd280f6bb05ac903e5ea36aa80001b7/icons/mark-github-24.svg) from GitHub's Primer Octicons. See the MIT notice below and [GitHub's logo guidelines](https://github.com/logos).
- `gitlab.svg`: [Tanuki SVG](https://res.cloudinary.com/about-gitlab-com/image/upload/v1751663476/ivl9wodt7tyl9sfj8zq2.svg) from the [GitLab™ press page](https://about.gitlab.com/press/). GITLAB is a trademark of GitLab Inc. in the United States and other countries and regions. The [trademark guidelines](https://handbook.gitlab.com/handbook/marketing/brand-experience/trademark-guidelines/) distinguish permission to name GitLab from permission to use its logo. The Community Edition distribution exception does not cover these diagrams. Confirm separate permission before publication.
- `azure-pipelines.svg`: [Azure Pipelines icon, 96 px](https://learn.microsoft.com/en-us/azure/devops/media/index/devopsiconpipelines96.svg?view=azure-devops) from [Microsoft Learn](https://learn.microsoft.com/en-us/azure/devops/?view=azure-devops). [Microsoft's trademark guidelines](https://www.microsoft.com/en-us/legal/intellectualproperty/trademarks) require an express license for product icons. Confirm coverage for this particular icon before publication. It is not the Azure DevOps icon in the Azure architecture pack.
- `backstage.svg`: [Backstage® black icon](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/projects/backstage/icon/black/backstage-icon-black.svg) from CNCF, for contrast on light backgrounds.
- `kubernetes.svg`: [Kubernetes® color icon](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/projects/kubernetes/icon/color/kubernetes-icon-color.svg) from CNCF.
- `eslint.svg`: [ESLint site icon](https://github.com/eslint/eslint.org/blob/836041cd52611da8f268f0e248c80910f681b70c/public/icon.svg). The original default colors remain on light tiles in both themes; the dark-background override was removed. See [Apache 2.0](public/schema/LICENSE-APACHE) and [ESLint branding](https://eslint.org/branding/).
- `archunit.svg`: [ArchUnit icon](https://github.com/TNG/ArchUnit/blob/1a5365927197c44ff5d144cbcb94a4f4f0554d57/logo/ArchUnit-Icon.svg), [Apache 2.0](public/schema/LICENSE-APACHE). [ArchUnit notice](https://github.com/TNG/ArchUnit/blob/1a5365927197c44ff5d144cbcb94a4f4f0554d57/NOTICE): Copyright 2016 and onwards Peter Gafert <peter.gafert@archunit.org>. This product includes software developed at TNG Technology Consulting GmbH (<https://www.tngtech.com/>).
- `atlantis.svg`: [Atlantis™ black icon](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/projects/atlantis/icon/black/atlantis-icon-black.svg) from CNCF. This is the project's grayscale variant.
- `postgresql.svg`: [Three-color Slonik](https://wiki.postgresql.org/images/a/a4/PostgreSQL_logo.3colors.svg) from the [PostgreSQL logo page](https://wiki.postgresql.org/wiki/Logo). Postgres, PostgreSQL and the Slonik Logo are trademarks or registered trademarks of the PostgreSQL Community Association of Canada. The [trademark policy](https://www.postgresql.org/about/policies/trademarks/) advises against presenting these marks with other trademarks or logos. Review any multi-logo layout before publication.
- `opentelemetry.svg`: [OpenTelemetry® color icon](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/projects/opentelemetry/icon/color/opentelemetry-icon-color.svg) from CNCF.
- `go.svg`: [Go logo](https://go.dev/images/go-logo-blue.svg) from the [Go brand guide](https://go.dev/brand). Go is a trademark of Google LLC.
- The inline Semgrep mark is the same project icon as in the [CI figure](app/components/AdoptionFigures.tsx). The name and logo belong to Semgrep.

Backstage, Kubernetes, Atlantis and OpenTelemetry are trademarks or registered trademarks of The Linux Foundation. The [CNCF artwork terms](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/LICENSE.md) refer to the [Linux Foundation trademark usage policy](https://www.linuxfoundation.org/legal/trademark-usage).

## GitHub Octicons: MIT License

Copyright (c) 2026 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
