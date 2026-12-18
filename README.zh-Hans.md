<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-1d40bc?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

面向 GitHub Actions 与 GitLab CI（包括 openCode.de 及公共机构自托管 Runner）的离线 ISO 19160-3 地址名录质量校验工具。

本 Action 封装了 `mailwoman register validate`，无需调用外部地理编码服务即可审计原始 CSV 地址名录（`input-csv`）或已封存的 SQLite `detail.db` 快照（`input-detail`）。每次运行时都会生成机器可读的 JSON 审计报告与独立完整的 HTML ISO 19160-3 报告，将缺陷摘要表写入 `$GITHUB_STEP_SUMMARY`，通过 `actions/upload-artifact@v4` 上传报告制品，随后再执行 `--strict` 质量门禁，从而保证失败的运行仍会发布诊断报告。

## 快速开始（CSV 地址名录）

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

标准 CSV 表头（US DOT NAD / NENA NG911、OpenAddresses、Ordnance Survey AddressBase Core 以及常见的 snake_case 列名）会被自动推断。传入 `column-map` 可映射自定义表头。

## 带快照差异源的已封存 `detail.db`

将已封存的 `detail.db` 与旧版 `detail.db` 快照进行对比审计时，设置 `diff-against`（以及可选的 `profile: google-content-partners`），即可在生成 HTML 和 JSON 报告的同时输出包含新增、修改与退役记录的 GeoJSON 差异源：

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

## 从源码测试尚未发布的 CLI 功能

将 `mailwoman-ref` 设为 `sister-software/mailwoman` 上的分支、标签或提交 SHA，即可从源码克隆并编译 CLI，而非从 npm 安装：

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## 输入参数

| 输入 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `input-csv` | 否* | `""` | 原始 CSV 地址名录的路径。与 `input-detail` 互斥。 |
| `input-detail` | 否* | `""` | 已封存的 `detail.db` SQLite 数据库路径。与 `input-csv` 互斥。 |
| `country` | 否 | `""` | 标记在 CSV 行上的 ISO 3166-1 alpha-2 国家/地区代码（例如 `US`、`GB`、`FR`、`DE`）。 |
| `column-map` | 否 | `""` | 用于 `input-csv` 的 JSON 列映射文件路径。 |
| `license` | 否 | `""` | `input-csv` 的 SPDX 许可证表达式，写入合成配套清单以用于合规义务检查。 |
| `strict` | 否 | `"true"` | 当存在错误级别的 ISO 19160-3 缺陷时以非零退出码终止步骤（`"true"` 或 `"false"`）。 |
| `diff-against` | 否 | `""` | 用于生成 GeoJSON 差异源的旧版已封存 `detail.db` 快照路径。 |
| `profile` | 否 | `""` | 差异源要素模式（`"standard"` 或 `"google-content-partners"`）。需配合 `diff-against` 使用。 |
| `report-name` | 否 | `"register-qa-report"` | 生成文件（`<name>.html`、`<name>.json`、可选 `<name>.diff.geojson`）及上传制品的基础名称。 |
| `mailwoman-version` | 否 | `"latest"` | 当 `mailwoman-ref` 为空时安装的 `mailwoman` npm 版本。 |
| `mailwoman-ref` | 否 | `""` | 用于替代 npm 安装、直接从源码构建的 `sister-software/mailwoman` Git 引用。 |

\* `input-csv` 与 `input-detail` 必须且只能设置其中一个。

## 输出参数

| 输出 | 说明 |
| --- | --- |
| `verdict` | 审计结论：`pass` 或 `fail`。 |
| `report-html` | 生成的独立 HTML ISO 19160-3 报告路径。 |
| `report-json` | 生成的 JSON ISO 19160-3 报告路径。 |
| `report-summary` | 写入 `$GITHUB_STEP_SUMMARY` 的 Markdown 摘要路径。 |
| `diff-geojson` | 设置 `diff-against` 时生成的 GeoJSON 差异源路径（否则为空）。 |
| `error-count` | 检测到的错误级别 ISO 19160-3 问题类别数量。 |
| `warning-count` | 检测到的警告级别 ISO 19160-3 问题类别数量。 |

## GitLab CI / openCode.de 模板

在 [openCode.de](https://opencode.de) 或自托管 GitLab 实例上运行的公共机构可以引入 [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml)。该模板与 GitHub Action 保持一致：运行 `mailwoman register validate`，生成 JSON 和独立 HTML 报告以及用于 GitLab 合并请求测试小组件的 JUnit XML 报告，在作业日志中打印缺陷摘要，通过 `artifacts: when: always` 上传全部报告，并强制执行 `REGISTER_STRICT`。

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

托管示例中的显式 `image:` 也兼容较旧的 `v1` 模板。使用已修正的模板时，省略 `image:` 的作业默认使用 `node:24-slim`，并可通过 `MAILWOMAN_NODE_IMAGE` 覆盖。

### 在无公共互联网访问的环境中运行

从经过审查的提交复制该模板到 `.gitlab/mailwoman-register-validate.yml`，并提交到使用方仓库。使用能够访问内部镜像仓库的 Docker Runner，以及已预装 Node.js 24、Bash 并将固定版本的 Mailwoman CLI 放入 `PATH` 的镜像。将示例镜像引用替换为内部镜像，建议按摘要（digest）固定版本。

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

`include:local` 可避免 GitLab 创建流水线时访问 GitHub。该作业覆盖了模板的引导逻辑，在缺少 CLI 时直接失败而不是尝试调用 npm。GitLab、Runner 和镜像仓库必须在隔离网络内相互可达。

## 示例仓库

参见 [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example)，获取包含人工构造的含缺陷与合规市政地址名录快照、并在 GitHub Actions 中完成验证的完整可用示例仓库。

## 许可证

采用 `AGPL-3.0-only OR LicenseRef-Commercial` 双重许可。详见 [`LICENSE`](./LICENSE)。
