<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-1d40bc?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

適用於 GitHub Actions 與 GitLab CI（包含 openCode.de 及公共機關自架 Runner）的離線 ISO 19160-3 地址名錄品質驗證工具。

此 Action 封裝 `mailwoman register validate`，無須呼叫外部地理編碼服務即可稽核原始 CSV 地址名錄（`input-csv`）或已封存的 SQLite `detail.db` 快照（`input-detail`）。每次執行皆會產出機器可讀的 JSON 稽核報告與獨立完整的 HTML ISO 19160-3 報告，將缺陷摘要表寫入 `$GITHUB_STEP_SUMMARY`，透過 `actions/upload-artifact@v4` 上傳報告產物，再套用 `--strict` 品質把關，讓失敗的執行依然會發佈診斷報告。

## 快速開始（CSV 地址名錄）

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

標準 CSV 標頭（US DOT NAD / NENA NG911、OpenAddresses、Ordnance Survey AddressBase Core 與常見的 snake_case 欄位名稱）會自動推斷。傳入 `column-map` 即可對應自訂標頭。

## 含快照差異串流的封存 `detail.db`

將已封存的 `detail.db` 與先前的 `detail.db` 快照進行稽核比對時，設定 `diff-against`（以及選用的 `profile: google-content-partners`），即可在 HTML 與 JSON 報告之外，一併產出包含新增、修改與停用紀錄的 GeoJSON 差異串流：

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

## 從原始碼測試尚未發佈的 CLI 功能

將 `mailwoman-ref` 設為 `sister-software/mailwoman` 上的分支、標籤或提交 SHA，即可改由原始碼複製並編譯 CLI，而不從 npm 安裝：

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## 輸入參數

| 輸入 | 必填 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `input-csv` | 否* | `""` | 原始 CSV 地址名錄的路徑。與 `input-detail` 互斥。 |
| `input-detail` | 否* | `""` | 已封存之 `detail.db` SQLite 資料庫的路徑。與 `input-csv` 互斥。 |
| `country` | 否 | `""` | 標記於 CSV 資料列的 ISO 3166-1 alpha-2 國家／地區代碼（例如 `US`、`GB`、`FR`、`DE`）。 |
| `column-map` | 否 | `""` | 供 `input-csv` 使用的 JSON 欄位對應檔案路徑。 |
| `license` | 否 | `""` | `input-csv` 的 SPDX 授權運算式，寫入合成配套資訊清單以進行義務檢查。 |
| `strict` | 否 | `"true"` | 當出現錯誤層級的 ISO 19160-3 缺陷時，以非零結束碼使步驟失敗（`"true"` 或 `"false"`）。 |
| `diff-against` | 否 | `""` | 供產出 GeoJSON 差異串流的先前封存 `detail.db` 快照路徑。 |
| `profile` | 否 | `""` | 差異串流圖徵綱要（`"standard"` 或 `"google-content-partners"`）。需搭配 `diff-against`。 |
| `report-name` | 否 | `"register-qa-report"` | 產生檔案（`<name>.html`、`<name>.json`、選用 `<name>.diff.geojson`）及上傳產物的基本名稱。 |
| `mailwoman-version` | 否 | `"latest"` | 當 `mailwoman-ref` 為空時所安裝的 `mailwoman` npm 版本。 |
| `mailwoman-ref` | 否 | `""` | 改從原始碼建置而非從 npm 安裝的 `sister-software/mailwoman` Git 參照。 |

\* `input-csv` 與 `input-detail` 必須且僅能設定其中一項。

## 輸出參數

| 輸出 | 說明 |
| --- | --- |
| `verdict` | 稽核結論：`pass` 或 `fail`。 |
| `report-html` | 產生的獨立 HTML ISO 19160-3 報告路徑。 |
| `report-json` | 產生的 JSON ISO 19160-3 報告路徑。 |
| `report-summary` | 寫入 `$GITHUB_STEP_SUMMARY` 的 Markdown 摘要路徑。 |
| `diff-geojson` | 設定 `diff-against` 時產生的 GeoJSON 差異串流路徑（否則為空）。 |
| `error-count` | 偵測到的錯誤層級 ISO 19160-3 問題類別數量。 |
| `warning-count` | 偵測到的警告層級 ISO 19160-3 問題類別數量。 |

## GitLab CI / openCode.de 範本

在 [openCode.de](https://opencode.de) 或自架 GitLab 執行個體上運作的公共機關可以引入 [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml)。此範本對應 GitHub Action 的行為：執行 `mailwoman register validate`，寫入 JSON 與獨立 HTML 報告，並產出供 GitLab 合併請求測試小工具使用的 JUnit XML 報告，於工作記錄印出缺陷摘要，透過 `artifacts: when: always` 上傳所有報告，並強制套用 `REGISTER_STRICT`。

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

託管範例中明確指定的 `image:` 亦相容較舊的 `v1` 範本。使用已修正的範本時，省略 `image:` 的工作預設會使用 `node:24-slim`，且可覆寫 `MAILWOMAN_NODE_IMAGE`。

### 在沒有公共網際網路連線的環境中執行

從已審查的提交將範本複製到 `.gitlab/mailwoman-register-validate.yml` 並提交至使用端儲存庫。使用可存取內部映像登錄庫的 Docker Runner，以及已預先包含 Node.js 24、Bash 並將固定版本 Mailwoman CLI 置於 `PATH` 中的映像檔。將範例映像檔參照替換為您的內部映像檔，建議以摘要（digest）鎖定。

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

`include:local` 可避免 GitLab 建立管線時連線至 GitHub。該工作會覆寫範本的啟動程序，在缺少 CLI 時直接失敗而不嘗試存取 npm。GitLab、Runner 與映像登錄庫必須在隔離網路內部彼此可連線。

## 範例儲存庫

參閱 [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example)，查看包含合成缺陷與乾淨市政地址名錄快照、並於 GitHub Actions 完成驗證的完整運作儲存庫。

## 授權

採 `AGPL-3.0-only OR LicenseRef-Commercial` 雙重授權。詳見 [`LICENSE`](./LICENSE)。
