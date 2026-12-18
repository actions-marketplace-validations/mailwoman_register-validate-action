<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-1d40bc?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

Validazione offline della qualità dei registri di indirizzi conforme a ISO 19160-3 per GitHub Actions e GitLab CI (inclusi openCode.de e runner self-hosted di enti pubblici).

Questa action incapsula `mailwoman register validate` per verificare un registro di indirizzi CSV grezzo (`input-csv`) o uno snapshot SQLite sigillato `detail.db` (`input-detail`) senza invocare servizi esterni di geocodifica. Ad ogni esecuzione genera sia un report di audit JSON leggibile da macchina sia un report HTML autonomo ISO 19160-3, scrive una tabella riepilogativa dei difetti in `$GITHUB_STEP_SUMMARY`, carica l'artefatto del report tramite `actions/upload-artifact@v4` e infine applica il gate di qualità `--strict`, così che anche le esecuzioni non riuscite pubblichino comunque il proprio report diagnostico.

## Avvio rapido (registro indirizzi CSV)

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

Le intestazioni CSV standard (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core e comuni colonne in snake_case) vengono dedotte automaticamente. Passare `column-map` per mappare intestazioni personalizzate.

## `detail.db` sigillato con feed di differenze tra snapshot

Quando si verifica un `detail.db` sigillato rispetto a uno snapshot `detail.db` precedente, impostare `diff-against` (e opzionalmente `profile: google-content-partners`) per generare un feed GeoJSON delle differenze (aggiunti, modificati, ritirati) insieme ai report HTML e JSON:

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

## Testare funzionalità CLI non ancora rilasciate dai sorgenti

Impostare `mailwoman-ref` su un branch, tag o SHA di commit di `sister-software/mailwoman` per clonare e compilare la CLI dai sorgenti invece di installarla da npm:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## Input

| Input | Obbligatorio | Predefinito | Descrizione |
| --- | --- | --- | --- |
| `input-csv` | No* | `""` | Percorso a un registro di indirizzi CSV grezzo. Mutuamente esclusivo con `input-detail`. |
| `input-detail` | No* | `""` | Percorso a un database SQLite sigillato `detail.db`. Mutuamente esclusivo con `input-csv`. |
| `country` | No | `""` | Codice paese ISO 3166-1 alpha-2 (ad esempio `US`, `GB`, `FR`, `DE`) applicato alle righe CSV. |
| `column-map` | No | `""` | Percorso a un file JSON di mappatura delle colonne per `input-csv`. |
| `license` | No | `""` | Espressione di licenza SPDX per `input-csv`, scritta in un manifest di supporto sintetico per i controlli sugli obblighi. |
| `strict` | No | `"true"` | Fa fallire lo step con codice di uscita diverso da zero in presenza di difetti ISO 19160-3 con gravità errore (`"true"` o `"false"`). |
| `diff-against` | No | `""` | Percorso a uno snapshot `detail.db` sigillato precedente rispetto al quale emettere un feed di differenze GeoJSON. |
| `profile` | No | `""` | Schema delle feature del feed di differenze (`"standard"` o `"google-content-partners"`). Richiede `diff-against`. |
| `report-name` | No | `"register-qa-report"` | Nome base per i file generati (`<name>.html`, `<name>.json`, opzionale `<name>.diff.geojson`) e per l'artefatto caricato. |
| `mailwoman-version` | No | `"latest"` | Versione npm di `mailwoman` installata quando `mailwoman-ref` è vuoto. |
| `mailwoman-ref` | No | `""` | Riferimento Git su `sister-software/mailwoman` da compilare dai sorgenti invece di installare da npm. |

\* Deve essere impostato esattamente uno tra `input-csv` e `input-detail`.

## Output

| Output | Descrizione |
| --- | --- |
| `verdict` | Esito dell'audit: `pass` o `fail`. |
| `report-html` | Percorso al report HTML autonomo ISO 19160-3 generato. |
| `report-json` | Percorso al report JSON ISO 19160-3 generato. |
| `report-summary` | Percorso al riepilogo Markdown scritto in `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | Percorso al feed di differenze GeoJSON generato quando `diff-against` è impostato (altrimenti vuoto). |
| `error-count` | Numero di categorie di problemi ISO 19160-3 con gravità errore rilevate. |
| `warning-count` | Numero di categorie di problemi ISO 19160-3 con gravità avviso rilevate. |

## Template GitLab CI / openCode.de

Gli enti pubblici che operano su [openCode.de](https://opencode.de) o su istanze GitLab self-hosted possono includere [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). Il template rispecchia la GitHub Action: esegue `mailwoman register validate`, produce report JSON e HTML autonomi oltre a un report JUnit XML per il widget di test delle Merge Request di GitLab, stampa un riepilogo dei difetti nel log del job, carica tutti i report con `artifacts: when: always` e applica `REGISTER_STRICT`.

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

La chiave esplicita `image:` nell'esempio ospitato funziona anche con i template `v1` meno recenti. Con un template corretto, i job che omettono `image:` usano `node:24-slim` per impostazione predefinita e possono sovrascrivere `MAILWOMAN_NODE_IMAGE`.

### Esecuzione senza accesso pubblico a Internet

Copiare il template da un commit verificato in `.gitlab/mailwoman-register-validate.yml` ed eseguirne il commit nel repository utilizzatore. Usare un runner Docker con accesso al registro interno e un'immagine che includa già Node.js 24, Bash e la CLI Mailwoman fissata nel `PATH`. Sostituire il riferimento immagine di esempio con la propria immagine interna, preferibilmente fissata tramite digest.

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

`include:local` evita richieste verso GitHub quando GitLab crea la pipeline. Il job sovrascrive il bootstrap del template così da fallire se la CLI manca invece di tentare npm. GitLab, il runner e il registro devono essere raggiungibili all'interno della rete isolata.

## Repository di esempio

Vedere [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) per un repository completo e funzionante con snapshot sintetici sporchi e puliti di un registro comunale di indirizzi verificati in GitHub Actions.

## Licenza

Doppia licenza `AGPL-3.0-only OR LicenseRef-Commercial`. Vedere [`LICENSE`](./LICENSE).
