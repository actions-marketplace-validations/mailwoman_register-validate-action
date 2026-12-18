<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-1d40bc?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-334155?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

# Mailwoman Register Validate Action

Validação offline de qualidade de cadastros de endereços conforme a norma ISO 19160-3 para GitHub Actions e GitLab CI (incluindo openCode.de e runners auto-hospedados de órgãos públicos).

Esta action encapsula `mailwoman register validate` para auditar um cadastro bruto de endereços em CSV (`input-csv`) ou um snapshot SQLite selado `detail.db` (`input-detail`) sem chamar serviços externos de geocodificação. Em cada execução, ela gera um relatório de auditoria JSON legível por máquina e um relatório HTML autocontido ISO 19160-3, grava uma tabela de resumo de defeitos em `$GITHUB_STEP_SUMMARY`, envia o artefato de relatório via `actions/upload-artifact@v4` e só então aplica o portão de qualidade `--strict`, garantindo que execuções com falha ainda publiquem seu relatório de diagnóstico.

## Início rápido (cadastro de endereços CSV)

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

Cabeçalhos CSV padrão (US DOT NAD / NENA NG911, OpenAddresses, Ordnance Survey AddressBase Core e colunas comuns em snake_case) são inferidos automaticamente. Passe `column-map` para mapear cabeçalhos personalizados.

## `detail.db` selado com feed de diferenças de snapshot

Ao auditar um `detail.db` selado em comparação com um snapshot `detail.db` anterior, defina `diff-against` (e opcionalmente `profile: google-content-partners`) para emitir um feed GeoJSON de diferenças (adicionados, modificados e descontinuados) junto aos relatórios HTML e JSON:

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

## Testando recursos não publicados da CLI a partir do código-fonte

Defina `mailwoman-ref` com uma branch, tag ou SHA de commit em `sister-software/mailwoman` para clonar e compilar a CLI a partir do código-fonte em vez de instalar via npm:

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

| Entrada | Obrigatória | Padrão | Descrição |
| --- | --- | --- | --- |
| `input-csv` | Não* | `""` | Caminho para um cadastro bruto de endereços em CSV. Mutuamente exclusivo com `input-detail`. |
| `input-detail` | Não* | `""` | Caminho para um banco SQLite selado `detail.db`. Mutuamente exclusivo com `input-csv`. |
| `country` | Não | `""` | Código de país ISO 3166-1 alfa-2 (por exemplo `US`, `GB`, `FR`, `DE`) atribuído às linhas do CSV. |
| `column-map` | Não | `""` | Caminho para um arquivo JSON de mapeamento de colunas para `input-csv`. |
| `license` | Não | `""` | Expressão de licença SPDX para `input-csv`, gravada em um manifesto auxiliar sintético para verificações de obrigações. |
| `strict` | Não | `"true"` | Falha o passo com código de saída diferente de zero quando houver defeitos ISO 19160-3 de gravidade erro (`"true"` ou `"false"`). |
| `diff-against` | Não | `""` | Caminho para um snapshot selado `detail.db` anterior contra o qual emitir um feed GeoJSON de diferenças. |
| `profile` | Não | `""` | Esquema de feições do feed de diferenças (`"standard"` ou `"google-content-partners"`). Requer `diff-against`. |
| `report-name` | Não | `"register-qa-report"` | Nome base para os arquivos gerados (`<name>.html`, `<name>.json`, opcional `<name>.diff.geojson`) e para o artefato enviado. |
| `mailwoman-version` | Não | `"latest"` | Versão npm do `mailwoman` instalada quando `mailwoman-ref` está vazio. |
| `mailwoman-ref` | Não | `""` | Referência Git em `sister-software/mailwoman` para compilar a partir do código-fonte em vez de instalar via npm. |

\* Exatamente um entre `input-csv` ou `input-detail` deve ser definido.

## Saídas

| Saída | Descrição |
| --- | --- |
| `verdict` | Veredicto da auditoria: `pass` ou `fail`. |
| `report-html` | Caminho para o relatório HTML autocontido ISO 19160-3 gerado. |
| `report-json` | Caminho para o relatório JSON ISO 19160-3 gerado. |
| `report-summary` | Caminho para o resumo em Markdown gravado em `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | Caminho para o feed GeoJSON de diferenças gerado quando `diff-against` é definido (vazio caso contrário). |
| `error-count` | Número de categorias de problemas ISO 19160-3 de gravidade erro detectadas. |
| `warning-count` | Número de categorias de problemas ISO 19160-3 de gravidade aviso detectadas. |

## Modelo GitLab CI / openCode.de

Órgãos públicos que operam no [openCode.de](https://opencode.de) ou em instâncias GitLab auto-hospedadas podem incluir [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). O modelo espelha a GitHub Action: executa `mailwoman register validate`, grava relatórios JSON e HTML autocontidos além de um relatório JUnit XML para o widget de testes de Merge Request do GitLab, imprime um resumo de defeitos no log do job, envia todos os relatórios sob `artifacts: when: always` e aplica `REGISTER_STRICT`.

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

A definição explícita de `image:` no exemplo hospedado também funciona com modelos `v1` mais antigos. Com um modelo corrigido, jobs que omitem `image:` usam `node:24-slim` por padrão e podem sobrescrever `MAILWOMAN_NODE_IMAGE`.

### Executar sem acesso público à Internet

Copie o modelo a partir de um commit revisado para `.gitlab/mailwoman-register-validate.yml` e faça commit dele no repositório consumidor. Use um runner Docker com acesso ao seu registro interno e uma imagem que já possua Node.js 24, Bash e a CLI do Mailwoman fixada no `PATH`. Substitua a referência de imagem de exemplo pela sua imagem interna, de preferência fixada por digest.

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

`include:local` evita uma requisição ao GitHub quando o GitLab cria o pipeline. O job substitui a inicialização do modelo para falhar caso a CLI esteja ausente em vez de tentar usar o npm. O GitLab, o runner e o registro precisam estar acessíveis dentro da rede isolada.

## Repositório de exemplo

Veja [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) para um repositório completo e funcional com snapshots sintéticos com erros e limpos de um cadastro municipal de endereços, verificados no GitHub Actions.

## Licença

Licenciamento duplo sob `AGPL-3.0-only OR LicenseRef-Commercial`. Consulte [`LICENSE`](./LICENSE).
