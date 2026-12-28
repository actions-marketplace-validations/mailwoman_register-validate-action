<p align="center">
  <a href="./README.md"><img src="https://mailwoman.post/img/badges/lang-en-inactive.svg" alt="English"></a>
  <a href="./README.de.md"><img src="https://mailwoman.post/img/badges/lang-de-inactive.svg" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://mailwoman.post/img/badges/lang-es-inactive.svg" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://mailwoman.post/img/badges/lang-fr-inactive.svg" alt="Français"></a>
  <a href="./README.it.md"><img src="https://mailwoman.post/img/badges/lang-it-inactive.svg" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://mailwoman.post/img/badges/lang-pt-BR-inactive.svg" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://mailwoman.post/img/badges/lang-ar-inactive.svg" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://mailwoman.post/img/badges/lang-zh-Hans-inactive.svg" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://mailwoman.post/img/badges/lang-zh-Hant-inactive.svg" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://mailwoman.post/img/badges/lang-ja-active.svg" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://mailwoman.post/img/badges/lang-ko-inactive.svg" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

オフライン住所インテリジェンス基盤 [Mailwoman](https://mailwoman.post) を基盤とした、GitHub Actions および GitLab CI（openCode.de や公的機関のセルフホストランナーを含む）向けのオフライン ISO 19160-3 住所台帳品質検証アクションです。

このアクションは `mailwoman register validate` をラップし、外部ジオコーディングサービスを呼び出すことなく、生の CSV 住所台帳（`input-csv`）または封印済み SQLite `detail.db` スナップショット（`input-detail`）を監査します。実行ごとに機械可読な JSON 監査レポートと自己完結型の HTML ISO 19160-3 レポートの両方を生成し、不備のサマリー表を `$GITHUB_STEP_SUMMARY` に書き込み、`actions/upload-artifact@v4` でレポートアーティファクトをアップロードした後に `--strict` 品質ゲートを適用するため、失敗した実行でも診断レポートが確実に公開されます。

## クイックスタート（CSV 住所台帳）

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

標準的な CSV ヘッダー（US DOT NAD / NENA NG911、OpenAddresses、Ordnance Survey AddressBase Core、および一般的なスネークケース列）は自動的に推定されます。独自のヘッダーを割り当てるには `column-map` を指定してください。

## スナップショット差分フィード付きの封印済み `detail.db`

封印済み `detail.db` を以前の `detail.db` スナップショットと比較して監査する場合、`diff-against`（およびオプションで `profile: google-content-partners`）を設定すると、HTML および JSON レポートに加えて追加・変更・廃止の GeoJSON 差分フィードが出力されます。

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

## 未リリースの CLI 機能をソースからテストする

`mailwoman-ref` に `sister-software/mailwoman` のブランチ、タグ、またはコミット SHA を指定すると、npm からインストールする代わりにソースから CLI をクローンしてコンパイルします。

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## 入力

| 入力 | 必須 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `input-csv` | いいえ* | `""` | 生の CSV 住所台帳へのパス。`input-detail` と排他です。 |
| `input-detail` | いいえ* | `""` | 封印済み `detail.db` SQLite データベースへのパス。`input-csv` と排他です。 |
| `country` | いいえ | `""` | CSV 行に付与する ISO 3166-1 alpha-2 国コード（例: `US`、`GB`、`FR`、`DE`）。 |
| `column-map` | いいえ | `""` | `input-csv` 用の JSON 列マッピングファイルへのパス。 |
| `license` | いいえ | `""` | `input-csv` の SPDX ライセンス式。義務チェック用の合成コンパニオンマニフェストに書き込まれます。 |
| `strict` | いいえ | `"true"` | エラー重大度の ISO 19160-3 不備がある場合に非ゼロ終了コードでステップを失敗させます（`"true"` または `"false"`）。 |
| `diff-against` | いいえ | `""` | GeoJSON 差分フィードを出力するための比較対象となる、以前の封印済み `detail.db` スナップショットへのパス。 |
| `profile` | いいえ | `""` | 差分フィードのフィーチャースキーマ（`"standard"` または `"google-content-partners"`）。`diff-against` が必要です。 |
| `report-name` | いいえ | `"register-qa-report"` | 生成ファイル（`<name>.html`、`<name>.json`、オプションで `<name>.diff.geojson`）およびアップロードされるアーティファクトのベース名。 |
| `mailwoman-version` | いいえ | `"latest"` | `mailwoman-ref` が空のときにインストールされる `mailwoman` の npm バージョン。 |
| `mailwoman-ref` | いいえ | `""` | npm からインストールする代わりにソースからビルドする `sister-software/mailwoman` の Git ref。 |

\* `input-csv` または `input-detail` のいずれか一方のみを指定する必要があります。

## 出力

| 出力 | 説明 |
| --- | --- |
| `verdict` | 監査判定: `pass` または `fail`。 |
| `report-html` | 生成された自己完結型 HTML ISO 19160-3 レポートへのパス。 |
| `report-json` | 生成された JSON ISO 19160-3 レポートへのパス。 |
| `report-summary` | `$GITHUB_STEP_SUMMARY` に書き込まれた Markdown サマリーへのパス。 |
| `diff-geojson` | `diff-against` が指定された場合に生成される GeoJSON 差分フィードへのパス（それ以外は空）。 |
| `error-count` | 検出されたエラー重大度の ISO 19160-3 問題カテゴリ数。 |
| `warning-count` | 検出された警告重大度の ISO 19160-3 問題カテゴリ数。 |

## GitLab CI / openCode.de テンプレート

[openCode.de](https://opencode.de) やセルフホストの GitLab インスタンスで運用している公的機関は [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml) をインクルードできます。このテンプレートは GitHub Action と同等の処理を行います。`mailwoman register validate` を実行し、JSON レポートと自己完結型 HTML レポートに加えて GitLab のマージリクエストテストウィジェット向け JUnit XML レポートを出力し、ジョブログに不備サマリーを表示し、`artifacts: when: always` ですべてのレポートをアップロードして、`REGISTER_STRICT` を適用します。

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

ホスト版の例にある明示的な `image:` は古い `v1` テンプレートでも動作します。修正済みテンプレートでは、`image:` を省略したジョブはデフォルトで `node:24-slim` を使用し、`MAILWOMAN_NODE_IMAGE` で上書きできます。

### パブリックインターネット接続なしで実行する

レビュー済みのコミットからテンプレートを `.gitlab/mailwoman-register-validate.yml` にコピーし、利用側リポジトリにコミットしてください。内部レジストリへアクセスできる Docker ランナーと、Node.js 24、Bash、および固定バージョンの Mailwoman CLI が `PATH` 上に導入済みのイメージを使用します。例のイメージ参照は、できればダイジェストで固定した内部イメージに置き換えてください。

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

`include:local` により、GitLab がパイプラインを作成する際の GitHub への取得を回避できます。このジョブはテンプレートのブートストラップを上書きし、CLI が見つからない場合に npm を試みず失敗するようにします。隔離ネットワーク内から GitLab、ランナー、およびレジストリへ到達できる必要があります。

## サンプルリポジトリ

GitHub Actions 上で検証済みの、不備あり・不備なしの合成自治体住所台帳スナップショットを含む完全な動作例については、[`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) を参照してください。

## ライセンス

この GitHub Action および GitLab CI テンプレートは `Apache-2.0` ライセンスです（[`LICENSE`](./LICENSE) を参照）。Mailwoman CLI およびコンテナイメージは `AGPL-3.0-only OR LicenseRef-Commercial` のデュアルライセンスを維持します。
