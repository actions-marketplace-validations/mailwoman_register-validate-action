<p align="center">
  <a href="./README.md"><img src="https://mailwoman.post/img/badges/lang-en-inactive.svg" alt="English"></a>
  <a href="./README.de.md"><img src="https://mailwoman.post/img/badges/lang-de-inactive.svg" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://mailwoman.post/img/badges/lang-es-active.svg" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://mailwoman.post/img/badges/lang-fr-inactive.svg" alt="Français"></a>
  <a href="./README.it.md"><img src="https://mailwoman.post/img/badges/lang-it-inactive.svg" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://mailwoman.post/img/badges/lang-pt-BR-inactive.svg" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://mailwoman.post/img/badges/lang-ar-inactive.svg" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://mailwoman.post/img/badges/lang-zh-Hans-inactive.svg" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://mailwoman.post/img/badges/lang-zh-Hant-inactive.svg" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://mailwoman.post/img/badges/lang-ja-inactive.svg" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://mailwoman.post/img/badges/lang-ko-inactive.svg" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

Validación sin conexión de calidad de registros de direcciones conforme a ISO 19160-3 para GitHub Actions y GitLab CI (incluidos openCode.de y ejecutores autoalojados de organismos públicos), impulsada por [Mailwoman](https://mailwoman.post), la plataforma sin conexión de inteligencia de direcciones.

Esta acción envuelve `mailwoman register validate` para auditar un registro de direcciones CSV sin procesar (`input-csv`) o una instantánea SQLite sellada `detail.db` (`input-detail`) sin invocar servicios externos de geocodificación. En cada ejecución genera tanto un informe de auditoría JSON legible por máquina como un informe HTML autocontenido conforme a ISO 19160-3, escribe una tabla resumen de defectos en `$GITHUB_STEP_SUMMARY`, sube el artefacto del informe mediante `actions/upload-artifact@v4` y aplica después la puerta de calidad `--strict` para que las ejecuciones fallidas sigan publicando su informe de diagnóstico.

## Inicio rápido (registro de direcciones CSV)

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

Los encabezados CSV estándar (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core y columnas habituales en snake_case) se infieren automáticamente. Pase `column-map` para asignar encabezados personalizados.

## `detail.db` sellada con flujo de diferencias entre instantáneas

Al auditar una `detail.db` sellada frente a una instantánea anterior de `detail.db`, configure `diff-against` (y opcionalmente `profile: google-content-partners`) para emitir un flujo de diferencias GeoJSON de registros añadidos, modificados y retirados junto con los informes HTML y JSON:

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

## Probar funciones no publicadas de la CLI desde el código fuente

Establezca `mailwoman-ref` a una rama, etiqueta o SHA de commit en `sister-software/mailwoman` para clonar y compilar la CLI desde el código fuente en lugar de instalarla desde npm:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## Entradas

| Entrada | Obligatoria | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `input-csv` | No* | `""` | Ruta a un registro de direcciones CSV sin procesar. Mutuamente excluyente con `input-detail`. |
| `input-detail` | No* | `""` | Ruta a una base de datos SQLite sellada `detail.db`. Mutuamente excluyente con `input-csv`. |
| `country` | No | `""` | Código de país ISO 3166-1 alfa-2 (por ejemplo `US`, `GB`, `FR`, `DE`) aplicado a las filas del CSV. |
| `column-map` | No | `""` | Ruta a un archivo JSON de mapeo de columnas para `input-csv`. |
| `license` | No | `""` | Expresión de licencia SPDX para `input-csv`, escrita en un manifiesto complementario sintético para verificaciones de obligaciones. |
| `strict` | No | `"true"` | Hace fallar el paso con código de salida distinto de cero cuando existen defectos ISO 19160-3 de gravedad error (`"true"` o `"false"`). |
| `diff-against` | No | `""` | Ruta a una instantánea anterior sellada de `detail.db` contra la cual emitir un flujo de diferencias GeoJSON. |
| `profile` | No | `""` | Esquema de entidades del flujo de diferencias (`"standard"` o `"google-content-partners"`). Requiere `diff-against`. |
| `report-name` | No | `"register-qa-report"` | Nombre base para los archivos generados (`<name>.html`, `<name>.json`, opcionalmente `<name>.diff.geojson`) y el artefacto subido. |
| `mailwoman-version` | No | `"latest"` | Versión npm de `mailwoman` instalada cuando `mailwoman-ref` está vacío. |
| `mailwoman-ref` | No | `""` | Referencia Git en `sister-software/mailwoman` para compilar desde el código fuente en lugar de instalar desde npm. |

\* Debe configurarse exactamente uno entre `input-csv` o `input-detail`.

## Salidas

| Salida | Descripción |
| --- | --- |
| `verdict` | Veredicto de auditoría: `pass` o `fail`. |
| `report-html` | Ruta al informe HTML autocontenido ISO 19160-3 generado. |
| `report-json` | Ruta al informe JSON ISO 19160-3 generado. |
| `report-summary` | Ruta al resumen en Markdown escrito en `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | Ruta al flujo de diferencias GeoJSON generado cuando se configura `diff-against` (vacío en caso contrario). |
| `error-count` | Número de categorías de incidencias ISO 19160-3 de gravedad error detectadas. |
| `warning-count` | Número de categorías de incidencias ISO 19160-3 de gravedad advertencia detectadas. |

## Plantilla para GitLab CI / openCode.de

Los organismos públicos que operan en [openCode.de](https://opencode.de) o en instancias autoalojadas de GitLab pueden incluir [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). La plantilla refleja la GitHub Action: ejecuta `mailwoman register validate`, genera informes JSON y HTML autocontenidos además de un informe JUnit XML para el widget de pruebas de Merge Requests de GitLab, imprime un resumen de defectos en el registro del trabajo, sube todos los informes bajo `artifacts: when: always` y hace cumplir `REGISTER_STRICT`.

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

La clave explícita `image:` en el ejemplo alojado también funciona con plantillas `v1` anteriores. Con una plantilla corregida, los trabajos que omiten `image:` usan `node:24-slim` por defecto y pueden sobrescribir `MAILWOMAN_NODE_IMAGE`.

### Ejecutar sin acceso público a Internet

Copie la plantilla desde un commit revisado en `.gitlab/mailwoman-register-validate.yml` y confírmela en el repositorio consumidor. Utilice un ejecutor Docker con acceso a su registro interno y una imagen que ya contenga Node.js 24, Bash y la CLI de Mailwoman fijada en `PATH`. Sustituya la referencia de imagen de ejemplo por su imagen interna, preferiblemente fijada por digest.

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

`include:local` evita una descarga desde GitHub cuando GitLab crea el pipeline. El trabajo anula el arranque de la plantilla para que falle si falta la CLI en lugar de intentar usar npm. GitLab, el ejecutor y el registro deben ser accesibles dentro de la red aislada.

## Repositorio de ejemplo

Consulte [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) para ver un repositorio completo y funcional con instantáneas sintéticas sucias y limpias de un registro municipal de direcciones verificadas en GitHub Actions.

## Licencia

Esta GitHub Action y la plantilla de GitLab CI tienen licencia `Apache-2.0` (consulte [`LICENSE`](./LICENSE)). La CLI y la imagen de contenedor de Mailwoman mantienen la licencia dual `AGPL-3.0-only OR LicenseRef-Commercial`.
