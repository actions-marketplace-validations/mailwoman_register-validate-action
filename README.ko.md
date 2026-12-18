<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-1d40bc?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

GitHub Actions 및 GitLab CI(openCode.de 및 자체 호스팅 공공기관 러너 포함)를 위한 오프라인 ISO 19160-3 주소 대장 품질 검증 액션입니다.

이 액션은 `mailwoman register validate`를 래핑하여 외부 지오코딩 서비스를 호출하지 않고 원시 CSV 주소 대장(`input-csv`) 또는 봉인된 SQLite `detail.db` 스냅샷(`input-detail`)을 감사합니다. 매 실행마다 기계 판독 가능한 JSON 감사 보고서와 자체 완결형 HTML ISO 19160-3 보고서를 모두 생성하고, 결함 요약 표를 `$GITHUB_STEP_SUMMARY`에 기록하며, `actions/upload-artifact@v4`로 보고서 아티팩트를 업로드한 뒤 `--strict` 품질 게이트를 적용하므로 실패한 실행에서도 진단 보고서가 게시됩니다.

## 빠른 시작(CSV 주소 대장)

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

표준 CSV 헤더(US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core 및 일반적인 snake_case 열)는 자동으로 추론됩니다. 사용자 지정 헤더를 매핑하려면 `column-map`을 전달하세요.

## 스냅샷 차이 피드가 포함된 봉인된 `detail.db`

봉인된 `detail.db`를 이전 `detail.db` 스냅샷과 비교하여 감사할 때 `diff-against`(및 선택적으로 `profile: google-content-partners`)를 설정하면 HTML 및 JSON 보고서와 함께 추가·수정·폐기된 GeoJSON 차이 피드를 출력합니다:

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

## 소스에서 미출시 CLI 기능 테스트

`mailwoman-ref`를 `sister-software/mailwoman`의 브랜치, 태그 또는 커밋 SHA로 설정하면 npm에서 설치하는 대신 소스에서 CLI를 클론하고 컴파일합니다:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## 입력

| 입력 | 필수 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `input-csv` | 아니요* | `""` | 원시 CSV 주소 대장 경로. `input-detail`과 상호 배타적입니다. |
| `input-detail` | 아니요* | `""` | 봉인된 `detail.db` SQLite 데이터베이스 경로. `input-csv`와 상호 배타적입니다. |
| `country` | 아니요 | `""` | CSV 행에 기록되는 ISO 3166-1 alpha-2 국가 코드(예: `US`, `GB`, `FR`, `DE`). |
| `column-map` | 아니요 | `""` | `input-csv`용 JSON 열 매핑 파일 경로. |
| `license` | 아니요 | `""` | `input-csv`의 SPDX 라이선스 표현식으로, 의무 사항 점검을 위해 합성 컴패니언 매니페스트에 기록됩니다. |
| `strict` | 아니요 | `"true"` | 오류 심각도의 ISO 19160-3 결함이 있을 때 0이 아닌 종료 코드로 단계를 실패 처리합니다(`"true"` 또는 `"false"`). |
| `diff-against` | 아니요 | `""` | GeoJSON 차이 피드를 생성할 비교 대상인 이전 봉인 `detail.db` 스냅샷 경로. |
| `profile` | 아니요 | `""` | 차이 피드 피처 스키마(`"standard"` 또는 `"google-content-partners"`). `diff-against`가 필요합니다. |
| `report-name` | 아니요 | `"register-qa-report"` | 생성되는 파일(`<name>.html`, `<name>.json`, 선택적 `<name>.diff.geojson`)과 업로드되는 아티팩트의 기본 이름. |
| `mailwoman-version` | 아니요 | `"latest"` | `mailwoman-ref`가 비어 있을 때 설치되는 `mailwoman`의 npm 버전. |
| `mailwoman-ref` | 아니요 | `""` | npm에서 설치하는 대신 소스에서 빌드할 `sister-software/mailwoman`의 Git ref. |

\* `input-csv` 또는 `input-detail` 중 정확히 하나를 설정해야 합니다.

## 출력

| 출력 | 설명 |
| --- | --- |
| `verdict` | 감사 판정: `pass` 또는 `fail`. |
| `report-html` | 생성된 자체 완결형 HTML ISO 19160-3 보고서 경로. |
| `report-json` | 생성된 JSON ISO 19160-3 보고서 경로. |
| `report-summary` | `$GITHUB_STEP_SUMMARY`에 기록된 Markdown 요약 경로. |
| `diff-geojson` | `diff-against`가 설정된 경우 생성된 GeoJSON 차이 피드 경로(그 외에는 빈 값). |
| `error-count` | 감지된 오류 심각도 ISO 19160-3 문제 범주 수. |
| `warning-count` | 감지된 경고 심각도 ISO 19160-3 문제 범주 수. |

## GitLab CI / openCode.de 템플릿

[openCode.de](https://opencode.de) 또는 자체 호스팅 GitLab 인스턴스에서 운영하는 공공기관은 [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml)을 포함할 수 있습니다. 이 템플릿은 GitHub Action과 동일한 방식으로 동작합니다. `mailwoman register validate`를 실행하고 JSON 및 자체 완결형 HTML 보고서와 GitLab 머지 리퀘스트 테스트 위젯용 JUnit XML 보고서를 작성하며, 작업 로그에 결함 요약을 출력하고, `artifacts: when: always` 아래 모든 보고서를 업로드한 뒤 `REGISTER_STRICT`를 적용합니다.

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

호스팅 예제의 명시적인 `image:`는 이전 `v1` 템플릿에서도 동작합니다. 수정된 템플릿에서는 `image:`를 생략한 작업이 기본적으로 `node:24-slim`을 사용하며 `MAILWOMAN_NODE_IMAGE`를 재정의할 수 있습니다.

### 공용 인터넷 접근 없이 실행

검토된 커밋에서 템플릿을 `.gitlab/mailwoman-register-validate.yml`로 복사하여 사용 측 리포지토리에 커밋하세요. 내부 레지스트리에 접근할 수 있는 Docker 러너와 Node.js 24, Bash, 고정된 Mailwoman CLI가 이미 `PATH`에 포함된 이미지를 사용합니다. 예제 이미지 참조는 내부 이미지로 교체하고 가능하면 다이제스트(digest)로 고정하세요.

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

`include:local`은 GitLab이 파이프라인을 생성할 때 GitHub에서 가져오는 요청을 방지합니다. 이 작업은 템플릿의 부트스트랩을 재정의하여 CLI가 없을 때 npm을 시도하지 않고 실패하도록 합니다. 격리된 네트워크 내부에서 GitLab, 러너 및 레지스트리에 접근할 수 있어야 합니다.

## 예제 리포지토리

GitHub Actions에서 검증된 합성 오류 및 정상 지자체 주소 대장 스냅샷이 포함된 완전한 동작 리포지토리는 [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example)을 참조하세요.

## 라이선스

`AGPL-3.0-only OR LicenseRef-Commercial` 이중 라이선스가 적용됩니다. [`LICENSE`](./LICENSE)를 참조하세요.
