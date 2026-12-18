<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-1d40bc?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

Offline ISO 19160-3 address register quality validation for GitHub Actions and GitLab CI (including openCode.de and self-hosted public-agency runners).

This action wraps `mailwoman register validate` to audit a raw CSV address register (`input-csv`) or a sealed SQLite `detail.db` snapshot (`input-detail`) without calling external geocoding services. On every run it generates both a machine-readable JSON audit report and a self-contained HTML ISO 19160-3 report, writes a defect summary table to `$GITHUB_STEP_SUMMARY`, uploads the report artifact via `actions/upload-artifact@v4`, and then enforces the `--strict` quality gate so failing runs still publish their diagnostic report.

## Quick start (CSV address register)

```yaml
name: Register QA

on:
  pull_request:
  push:
    branches: [main]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate municipal address CSV
        uses: mailwoman/register-validate-action@v1
        with:
          input-csv: data/addresses.csv
          country: US
          license: CC0-1.0
          strict: "true"
          report-name: municipal-register-qa
```

Standard CSV headers (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core, and common snake-case columns) are inferred automatically. Pass `column-map` to map custom headers.

## Sealed `detail.db` with snapshot diff feed

When auditing a sealed `detail.db` against a prior `detail.db` snapshot, set `diff-against` (and optionally `profile: google-content-partners`) to emit an added/modified/retired GeoJSON diff feed alongside the HTML and JSON reports:

```yaml
- name: Validate detail.db and export snapshot diff
  uses: mailwoman/register-validate-action@v1
  with:
    input-detail: build/2026-12/detail.db
    diff-against: build/2026-11/detail.db
    profile: google-content-partners
    strict: "true"
    report-name: monthly-register-qa
```

## Testing unreleased CLI features from source

Set `mailwoman-ref` to a branch, tag, or commit SHA on `sister-software/mailwoman` to clone and compile the CLI from source instead of installing from npm:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `input-csv` | No* | `""` | Path to a raw CSV address register. Mutually exclusive with `input-detail`. |
| `input-detail` | No* | `""` | Path to a sealed `detail.db` SQLite database. Mutually exclusive with `input-csv`. |
| `country` | No | `""` | ISO 3166-1 alpha-2 country code (for example `US`, `GB`, `FR`, `DE`) stamped on CSV rows. |
| `column-map` | No | `""` | Path to a JSON column-mapping file for `input-csv`. |
| `license` | No | `""` | SPDX license expression for `input-csv`, written to a synthetic companion manifest for obligation checks. |
| `strict` | No | `"true"` | Fail the step with non-zero exit code when error-severity ISO 19160-3 defects are present (`"true"` or `"false"`). |
| `diff-against` | No | `""` | Path to a prior sealed `detail.db` snapshot to emit a GeoJSON diff feed against. |
| `profile` | No | `""` | Diff-feed feature schema (`"standard"` or `"google-content-partners"`). Requires `diff-against`. |
| `report-name` | No | `"register-qa-report"` | Base name for generated files (`<name>.html`, `<name>.json`, optional `<name>.diff.geojson`) and the uploaded artifact. |
| `mailwoman-version` | No | `"latest"` | npm version of `mailwoman` installed when `mailwoman-ref` is empty. |
| `mailwoman-ref` | No | `""` | Git ref on `sister-software/mailwoman` to build from source instead of installing from npm. |

\* Exactly one of `input-csv` or `input-detail` must be set.

## Outputs

| Output | Description |
| --- | --- |
| `verdict` | Audit verdict: `pass` or `fail`. |
| `report-html` | Path to the generated self-contained HTML ISO 19160-3 report. |
| `report-json` | Path to the generated JSON ISO 19160-3 report. |
| `report-summary` | Path to the Markdown summary written to `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | Path to the generated GeoJSON diff feed when `diff-against` is set (empty otherwise). |
| `error-count` | Number of error-severity ISO 19160-3 issue categories detected. |
| `warning-count` | Number of warning-severity ISO 19160-3 issue categories detected. |

## GitLab CI / openCode.de template

Public agencies operating on [openCode.de](https://opencode.de) or self-hosted GitLab instances can include [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). The template mirrors the GitHub Action: it runs `mailwoman register validate`, writes JSON and self-contained HTML reports plus a JUnit XML report for GitLab's Merge Request test widget, prints a defect summary to the job log, uploads all reports under `artifacts: when: always`, and enforces `REGISTER_STRICT`.

```yaml
include:
  - remote: "https://raw.githubusercontent.com/mailwoman/register-validate-action/v1/templates/.gitlab-ci.yml"

register:validate:
  extends: .mailwoman_register_validate
  image: node:24-slim
  variables:
    REGISTER_INPUT_CSV: "data/addresses.csv"
    REGISTER_COUNTRY: "DE"
    REGISTER_STRICT: "true"
    REGISTER_REPORT_NAME: "municipal-register-qa"
```

The explicit `image:` in the hosted example also works with older `v1` templates. With a corrected template, jobs that omit `image:` use `node:24-slim` by default and can override `MAILWOMAN_NODE_IMAGE`.

### Run without public internet access

Copy the template from a reviewed commit into `.gitlab/mailwoman-register-validate.yml` and commit it to the consuming repository. Use a Docker runner that can access your internal registry, and an image that already has Node.js 24, Bash, and the pinned Mailwoman CLI on `PATH`. Replace the example image reference with your internal image, preferably pinned by digest.

```yaml
include:
  - local: /.gitlab/mailwoman-register-validate.yml

register:validate:
  extends: .mailwoman_register_validate
  image: registry.internal/ci/mailwoman-register-qa:12.7.0
  before_script:
    - command -v mailwoman
  variables:
    REGISTER_INPUT_CSV: "data/addresses.csv"
    REGISTER_COUNTRY: "DE"
    REGISTER_STRICT: "true"
```

`include:local` avoids a GitHub fetch when GitLab creates the pipeline. The job overrides the template’s bootstrap so it fails if the CLI is missing instead of trying npm. GitLab, the runner, and the registry must be reachable inside the isolated network.

## Example repository

See [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) for a complete working repository with synthetic dirty and clean municipal address register snapshots verified in GitHub Actions.

## License

Dual-licensed under `AGPL-3.0-only OR LicenseRef-Commercial`. See [`LICENSE`](./LICENSE).
