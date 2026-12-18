<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-1d40bc?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

Validation hors ligne de la qualité des registres d'adresses selon la norme ISO 19160-3 pour GitHub Actions et GitLab CI (y compris openCode.de et les runners auto-hébergés des administrations publiques).

Cette action encapsule `mailwoman register validate` pour auditer un registre d'adresses CSV brut (`input-csv`) ou un instantané SQLite scellé `detail.db` (`input-detail`) sans appeler de services de géocodage externes. À chaque exécution, elle génère un rapport d'audit JSON exploitable par machine ainsi qu'un rapport HTML autonome ISO 19160-3, écrit un tableau récapitulatif des anomalies dans `$GITHUB_STEP_SUMMARY`, téléverse l'artefact de rapport via `actions/upload-artifact@v4`, puis applique la porte de qualité `--strict` afin que les exécutions en échec publient tout de même leur rapport de diagnostic.

## Démarrage rapide (registre d'adresses CSV)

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

Les en-têtes CSV standard (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core et colonnes courantes en snake_case) sont détectés automatiquement. Passez `column-map` pour faire correspondre des en-têtes personnalisés.

## Base `detail.db` scellée avec flux différentiel d'instantanés

Lors de l'audit d'une base `detail.db` scellée par rapport à un instantané `detail.db` antérieur, définissez `diff-against` (et éventuellement `profile: google-content-partners`) afin de produire un flux différentiel GeoJSON des entrées ajoutées, modifiées et retirées en plus des rapports HTML et JSON :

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

## Tester des fonctionnalités CLI non publiées depuis les sources

Définissez `mailwoman-ref` sur une branche, un tag ou un SHA de commit sur `sister-software/mailwoman` pour cloner et compiler la CLI depuis les sources au lieu de l'installer depuis npm :

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## Entrées

| Entrée | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- |
| `input-csv` | Non* | `""` | Chemin vers un registre d'adresses CSV brut. Mutuellement exclusif avec `input-detail`. |
| `input-detail` | Non* | `""` | Chemin vers une base SQLite scellée `detail.db`. Mutuellement exclusif avec `input-csv`. |
| `country` | Non | `""` | Code pays ISO 3166-1 alpha-2 (par exemple `US`, `GB`, `FR`, `DE`) attribué aux lignes du CSV. |
| `column-map` | Non | `""` | Chemin vers un fichier JSON de correspondance de colonnes pour `input-csv`. |
| `license` | Non | `""` | Expression de licence SPDX pour `input-csv`, écrite dans un manifeste compagnon synthétique pour vérifier les obligations. |
| `strict` | Non | `"true"` | Fait échouer l'étape avec un code de sortie non nul lorsque des défauts ISO 19160-3 de gravité erreur sont présents (`"true"` ou `"false"`). |
| `diff-against` | Non | `""` | Chemin vers un instantané scellé `detail.db` antérieur par rapport auquel émettre un flux différentiel GeoJSON. |
| `profile` | Non | `""` | Schéma d'entités du flux différentiel (`"standard"` ou `"google-content-partners"`). Nécessite `diff-against`. |
| `report-name` | Non | `"register-qa-report"` | Nom de base des fichiers générés (`<name>.html`, `<name>.json`, éventuellement `<name>.diff.geojson`) et de l'artefact téléversé. |
| `mailwoman-version` | Non | `"latest"` | Version npm de `mailwoman` installée lorsque `mailwoman-ref` est vide. |
| `mailwoman-ref` | Non | `""` | Référence Git sur `sister-software/mailwoman` à compiler depuis les sources au lieu d'installer depuis npm. |

\* Exactement un paramètre parmi `input-csv` ou `input-detail` doit être défini.

## Sorties

| Sortie | Description |
| --- | --- |
| `verdict` | Verdict de l'audit : `pass` ou `fail`. |
| `report-html` | Chemin vers le rapport HTML autonome ISO 19160-3 généré. |
| `report-json` | Chemin vers le rapport JSON ISO 19160-3 généré. |
| `report-summary` | Chemin vers le résumé Markdown écrit dans `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | Chemin vers le flux différentiel GeoJSON généré lorsque `diff-against` est défini (vide sinon). |
| `error-count` | Nombre de catégories d'anomalies ISO 19160-3 de gravité erreur détectées. |
| `warning-count` | Nombre de catégories d'anomalies ISO 19160-3 de gravité avertissement détectées. |

## Modèle GitLab CI / openCode.de

Les organismes publics opérant sur [openCode.de](https://opencode.de) ou sur des instances GitLab auto-hébergées peuvent inclure [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). Le modèle reflète la GitHub Action : il exécute `mailwoman register validate`, produit des rapports JSON et HTML autonomes ainsi qu'un rapport JUnit XML pour le widget de tests des Merge Requests GitLab, affiche un résumé des anomalies dans le journal du job, téléverse tous les rapports via `artifacts: when: always` et applique `REGISTER_STRICT`.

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

La directive explicite `image:` dans l'exemple hébergé fonctionne également avec les anciens modèles `v1`. Avec un modèle corrigé, les jobs qui omettent `image:` utilisent `node:24-slim` par défaut et peuvent surcharger `MAILWOMAN_NODE_IMAGE`.

### Exécuter sans accès public à Internet

Copiez le modèle depuis un commit vérifié dans `.gitlab/mailwoman-register-validate.yml` et committez-le dans le dépôt consommateur. Utilisez un runner Docker ayant accès à votre registre interne ainsi qu'une image contenant déjà Node.js 24, Bash et la CLI Mailwoman figée dans `PATH`. Remplacez la référence d'image d'exemple par votre image interne, idéalement figée par digest.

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

`include:local` évite toute requête vers GitHub lors de la création du pipeline par GitLab. Le job surcharge l'amorçage du modèle afin d'échouer si la CLI est absente au lieu de tenter npm. GitLab, le runner et le registre doivent être joignables dans le réseau isolé.

## Dépôt d'exemple

Consultez [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) pour un dépôt complet et fonctionnel contenant des instantanés synthétiques défectueux et propres d'un registre municipal d'adresses, vérifiés dans GitHub Actions.

## Licence

Double licence `AGPL-3.0-only OR LicenseRef-Commercial`. Voir [`LICENSE`](./LICENSE).
