<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-1d40bc?style=flat-square" alt="Deutsch"></a>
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

Offline-Qualitätsprüfung für Adressregister nach ISO 19160-3 für GitHub Actions und GitLab CI (einschließlich openCode.de und selbst gehosteter Behörden-Runner).

Diese Action kapselt `mailwoman register validate`, um ein rohes CSV-Adressregister (`input-csv`) oder einen versiegelten SQLite-Schnappschuss `detail.db` (`input-detail`) ohne Aufrufe externer Geokodierungsdienste zu prüfen. Bei jedem Durchlauf erzeugt sie sowohl einen maschinenlesbaren JSON-Prüfbericht als auch einen eigenständigen HTML-Bericht nach ISO 19160-3, schreibt eine Fehlerübersichtstabelle in `$GITHUB_STEP_SUMMARY`, lädt das Berichtsartefakt über `actions/upload-artifact@v4` hoch und setzt anschließend das `--strict`-Qualitäts-Gate durch, sodass auch fehlschlagende Läufe ihren Diagnosebericht veröffentlichen.

## Schnellstart (CSV-Adressregister)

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

Gängige CSV-Spaltenköpfe (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core sowie übliche Snake-Case-Spalten) werden automatisch erkannt. Übergeben Sie `column-map`, um benutzerdefinierte Spaltenköpfe zuzuordnen.

## Versiegelte `detail.db` mit Schnappschuss-Diff-Feed

Wenn Sie eine versiegelte `detail.db` gegen einen vorherigen `detail.db`-Schnappschuss prüfen, setzen Sie `diff-against` (und optional `profile: google-content-partners`), um zusätzlich zu den HTML- und JSON-Berichten einen GeoJSON-Diff-Feed mit hinzugefügten, geänderten und stillgelegten Einträgen auszugeben:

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

## Unveröffentlichte CLI-Funktionen aus dem Quellcode testen

Setzen Sie `mailwoman-ref` auf einen Branch, ein Tag oder einen Commit-SHA in `sister-software/mailwoman`, um die CLI aus dem Quellcode zu klonen und zu kompilieren statt sie über npm zu installieren:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## Eingaben

| Eingabe | Erforderlich | Standard | Beschreibung |
| --- | --- | --- | --- |
| `input-csv` | Nein* | `""` | Pfad zu einem rohen CSV-Adressregister. Schließt `input-detail` gegenseitig aus. |
| `input-detail` | Nein* | `""` | Pfad zu einer versiegelten SQLite-Datenbank `detail.db`. Schließt `input-csv` gegenseitig aus. |
| `country` | Nein | `""` | ISO-3166-1-Alpha-2-Ländercode (zum Beispiel `US`, `GB`, `FR`, `DE`), der den CSV-Zeilen zugeordnet wird. |
| `column-map` | Nein | `""` | Pfad zu einer JSON-Spaltenzuordnungsdatei für `input-csv`. |
| `license` | Nein | `""` | SPDX-Lizenzausdruck für `input-csv`, der für Pflichtenprüfungen in ein synthetisches Begleitmanifest geschrieben wird. |
| `strict` | Nein | `"true"` | Schritt mit einem Rückgabecode ungleich Null abbrechen, wenn ISO-19160-3-Mängel mit Schweregrad Fehler vorliegen (`"true"` oder `"false"`). |
| `diff-against` | Nein | `""` | Pfad zu einem vorherigen versiegelten `detail.db`-Schnappschuss, gegen den ein GeoJSON-Diff-Feed erzeugt wird. |
| `profile` | Nein | `""` | Feature-Schema des Diff-Feeds (`"standard"` oder `"google-content-partners"`). Erfordert `diff-against`. |
| `report-name` | Nein | `"register-qa-report"` | Basisname für erzeugte Dateien (`<name>.html`, `<name>.json`, optional `<name>.diff.geojson`) und das hochgeladene Artefakt. |
| `mailwoman-version` | Nein | `"latest"` | npm-Version von `mailwoman`, die installiert wird, wenn `mailwoman-ref` leer ist. |
| `mailwoman-ref` | Nein | `""` | Git-Ref in `sister-software/mailwoman`, der statt einer npm-Installation aus dem Quellcode gebaut wird. |

\* Genau eines von `input-csv` oder `input-detail` muss gesetzt sein.

## Ausgaben

| Ausgabe | Beschreibung |
| --- | --- |
| `verdict` | Prüfurteil: `pass` oder `fail`. |
| `report-html` | Pfad zum erzeugten eigenständigen HTML-Bericht nach ISO 19160-3. |
| `report-json` | Pfad zum erzeugten JSON-Bericht nach ISO 19160-3. |
| `report-summary` | Pfad zur Markdown-Zusammenfassung, die in `$GITHUB_STEP_SUMMARY` geschrieben wurde. |
| `diff-geojson` | Pfad zum erzeugten GeoJSON-Diff-Feed, wenn `diff-against` gesetzt ist (andernfalls leer). |
| `error-count` | Anzahl der erkannten ISO-19160-3-Problemkategorien mit Schweregrad Fehler. |
| `warning-count` | Anzahl der erkannten ISO-19160-3-Problemkategorien mit Schweregrad Warnung. |

## Vorlage für GitLab CI / openCode.de

Öffentliche Stellen auf [openCode.de](https://opencode.de) oder selbst gehosteten GitLab-Instanzen können [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml) einbinden. Die Vorlage entspricht der GitHub Action: Sie führt `mailwoman register validate` aus, schreibt JSON- und eigenständige HTML-Berichte sowie einen JUnit-XML-Bericht für GitLabs Merge-Request-Test-Widget, gibt eine Fehlerzusammenfassung im Job-Log aus, lädt alle Berichte unter `artifacts: when: always` hoch und setzt `REGISTER_STRICT` durch.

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

Das explizite `image:` im gehosteten Beispiel funktioniert auch mit älteren `v1`-Vorlagen. Bei einer korrigierten Vorlage verwenden Jobs ohne `image:` standardmäßig `node:24-slim` und können `MAILWOMAN_NODE_IMAGE` überschreiben.

### Betrieb ohne öffentlichen Internetzugang

Kopieren Sie die Vorlage aus einem geprüften Commit nach `.gitlab/mailwoman-register-validate.yml` und committen Sie sie im nutzenden Repository. Verwenden Sie einen Docker-Runner mit Zugriff auf Ihre interne Registry sowie ein Image, das bereits Node.js 24, Bash und die festgesetzte Mailwoman-CLI im `PATH` enthält. Ersetzen Sie die Beispiel-Image-Referenz durch Ihr internes Image, idealerweise über dessen Digest fixiert.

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

`include:local` vermeidet einen Abruf von GitHub beim Erstellen der GitLab-Pipeline. Der Job überschreibt das Bootstrap-Skript der Vorlage, sodass er fehlschlägt, falls die CLI fehlt, statt npm aufzurufen. GitLab, der Runner und die Registry müssen innerhalb des isolierten Netzes erreichbar sein.

## Beispiel-Repository

Siehe [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) für ein vollständiges, funktionierendes Repository mit synthetischen fehlerhaften und sauberen kommunalen Adressregister-Schnappschüssen, die in GitHub Actions verifiziert werden.

## Lizenz

Doppellizenziert unter `AGPL-3.0-only OR LicenseRef-Commercial`. Siehe [`LICENSE`](./LICENSE).
