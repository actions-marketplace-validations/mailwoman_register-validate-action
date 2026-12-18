<p align="center">
  <a href="./README.md"><img src="https://img.shields.io/badge/lang-English-334155?style=flat-square" alt="English"></a>
  <a href="./README.de.md"><img src="https://img.shields.io/badge/lang-Deutsch-334155?style=flat-square" alt="Deutsch"></a>
  <a href="./README.es.md"><img src="https://img.shields.io/badge/lang-Espa%C3%B1ol-334155?style=flat-square" alt="Español"></a>
  <a href="./README.fr.md"><img src="https://img.shields.io/badge/lang-Fran%C3%A7ais-334155?style=flat-square" alt="Français"></a>
  <a href="./README.it.md"><img src="https://img.shields.io/badge/lang-Italiano-334155?style=flat-square" alt="Italiano"></a>
  <a href="./README.pt-BR.md"><img src="https://img.shields.io/badge/lang-Portugu%C3%AAs%20(BR)-334155?style=flat-square" alt="Português (Brasil)"></a>
  <a href="./README.ar.md"><img src="https://img.shields.io/badge/lang-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9-1d40bc?style=flat-square" alt="العربية"></a>
  <a href="./README.zh-Hans.md"><img src="https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="简体中文"></a>
  <a href="./README.zh-Hant.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-334155?style=flat-square" alt="繁體中文"></a>
  <a href="./README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-334155?style=flat-square" alt="日本語"></a>
  <a href="./README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-334155?style=flat-square" alt="한국어"></a>
</p>

<div dir="rtl">

# Mailwoman Register Validate Action

التحقق غير المتصل من جودة سجلات العناوين وفق معيار ISO 19160-3 لمنصتي GitHub Actions وGitLab CI (بما في ذلك openCode.de ومنفّذات الجهات العامة المستضافة ذاتيًا).

يغلّف هذا الإجراء الأمر `mailwoman register validate` لتدقيق سجل عناوين CSV خام (`input-csv`) أو لقطة SQLite مختومة `detail.db` (`input-detail`) دون استدعاء أي خدمات ترميز جغرافي خارجية. في كل تشغيل يُنشئ تقرير تدقيق JSON قابلًا للقراءة آليًا وتقرير HTML مستقلًا وفق ISO 19160-3، ويكتب جدول ملخص العيوب في `$GITHUB_STEP_SUMMARY`، ويرفع حزمة التقرير عبر `actions/upload-artifact@v4`، ثم يطبّق بوابة الجودة `--strict` بحيث تظل عمليات التشغيل الفاشلة تنشر تقريرها التشخيصي.

## البدء السريع (سجل عناوين CSV)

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

تُستنتج ترويسات CSV القياسية (US DOT NAD / NENA NG911 وOpenAddresses وOrdnance Survey AddressBase Core وأعمدة snake_case الشائعة) تلقائيًا. مرّر `column-map` لربط الترويسات المخصصة.

## ملف `detail.db` مختوم مع تغذية فروقات اللقطات

عند تدقيق ملف `detail.db` مختوم مقابل لقطة `detail.db` سابقة، اضبط `diff-against` (واختياريًا `profile: google-content-partners`) لإخراج تغذية فروقات GeoJSON تشمل السجلات المضافة والمعدّلة والمتقاعدة إلى جانب تقريري HTML وJSON:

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

## اختبار مزايا CLI غير المنشورة من المصدر

اضبط `mailwoman-ref` على فرع أو وسم أو معرّف SHA لإيداع في `sister-software/mailwoman` لاستنساخ واجهة سطر الأوامر وتجميعها من المصدر بدلًا من تثبيتها من npm:

```yaml
- name: Validate CSV with main branch CLI
  uses: mailwoman/register-validate-action@v1
  with:
    input-csv: data/addresses.csv
    country: US
    strict: "true"
    mailwoman-ref: main
```

## المدخلات

| المدخل | مطلوب | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `input-csv` | لا* | `""` | مسار إلى سجل عناوين CSV خام. يتنافى مع `input-detail`. |
| `input-detail` | لا* | `""` | مسار إلى قاعدة بيانات SQLite مختومة `detail.db`. يتنافى مع `input-csv`. |
| `country` | لا | `""` | رمز البلد ISO 3166-1 alpha-2 (مثل `US` أو `GB` أو `FR` أو `DE`) يُوسَم به صفوف CSV. |
| `column-map` | لا | `""` | مسار إلى ملف JSON لربط الأعمدة لملف `input-csv`. |
| `license` | لا | `""` | تعبير ترخيص SPDX لملف `input-csv`، يُكتب في بيان مرافق اصطناعي لفحص الالتزامات. |
| `strict` | لا | `"true"` | إفشال الخطوة برمز خروج غير صفري عند وجود عيوب ISO 19160-3 بدرجة خطورة خطأ (`"true"` أو `"false"`). |
| `diff-against` | لا | `""` | مسار إلى لقطة `detail.db` مختومة سابقة لإصدار تغذية فروقات GeoJSON مقابلها. |
| `profile` | لا | `""` | مخطط المعالم لتغذية الفروقات (`"standard"` أو `"google-content-partners"`). يتطلب `diff-against`. |
| `report-name` | لا | `"register-qa-report"` | الاسم الأساسي للملفات المُولَّدة (`<name>.html`، `<name>.json`، واختياريًا `<name>.diff.geojson`) وللأداة المرفوعة. |
| `mailwoman-version` | لا | `"latest"` | إصدار npm من `mailwoman` الذي يُثبَّت عندما يكون `mailwoman-ref` فارغًا. |
| `mailwoman-ref` | لا | `""` | مرجع Git في `sister-software/mailwoman` للبناء من المصدر بدلًا من التثبيت من npm. |

\* يجب تحديد واحد فقط بالضبط من `input-csv` أو `input-detail`.

## المخرجات

| المخرج | الوصف |
| --- | --- |
| `verdict` | نتيجة التدقيق: `pass` أو `fail`. |
| `report-html` | مسار إلى تقرير HTML المستقل المُولَّد وفق ISO 19160-3. |
| `report-json` | مسار إلى تقرير JSON المُولَّد وفق ISO 19160-3. |
| `report-summary` | مسار إلى ملخص Markdown المكتوب في `$GITHUB_STEP_SUMMARY`. |
| `diff-geojson` | مسار إلى تغذية فروقات GeoJSON المُولَّدة عند ضبط `diff-against` (وفارغ خلاف ذلك). |
| `error-count` | عدد فئات مشكلات ISO 19160-3 المكتشفة بدرجة خطورة خطأ. |
| `warning-count` | عدد فئات مشكلات ISO 19160-3 المكتشفة بدرجة خطورة تحذير. |

## قالب GitLab CI / openCode.de

يمكن للجهات العامة العاملة على [openCode.de](https://opencode.de) أو على مثيلات GitLab المستضافة ذاتيًا تضمين [`templates/.gitlab-ci.yml`](./templates/.gitlab-ci.yml). يحاكي القالب GitHub Action: فهو يشغّل `mailwoman register validate`، ويكتب تقارير JSON وHTML مستقلة بالإضافة إلى تقرير JUnit XML لأداة اختبارات طلبات الدمج في GitLab، ويطبع ملخص العيوب في سجل المهمة، ويرفع جميع التقارير ضمن `artifacts: when: always`، ويطبّق `REGISTER_STRICT`.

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

تعمل تعليمة `image:` الصريحة في المثال المستضاف أيضًا مع قوالب `v1` الأقدم. مع قالب مُصحَّح، تستخدم المهام التي تغفل `image:` الصورة `node:24-slim` افتراضيًا ويمكنها تجاوز `MAILWOMAN_NODE_IMAGE`.

### التشغيل دون اتصال بالإنترنت العام

انسخ القالب من إيداع مُراجع إلى `.gitlab/mailwoman-register-validate.yml` وأودعه في المستودع المستهلك. استخدم منفّذ Docker يمكنه الوصول إلى سجل الحاويات الداخلي لديك، وصورة تحتوي مسبقًا على Node.js 24 وBash وواجهة سطر أوامر Mailwoman المثبّتة ضمن `PATH`. استبدل مرجع صورة المثال بصورتك الداخلية، ويفضّل تثبيتها عبر بصمتها (digest).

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

يتجنب `include:local` أي جلب من GitHub عند إنشاء خط الأنابيب في GitLab. وتتجاوز المهمة تهيئة القالب بحيث تفشل إذا كانت أداة CLI مفقودة بدلًا من محاولة استخدام npm. يجب أن يكون GitLab والمنفّذ وسجل الحاويات قابلة للوصول داخل الشبكة المعزولة.

## مستودع مثال

راجع [`mailwoman/municipal-register-qa-example`](https://github.com/mailwoman/municipal-register-qa-example) للاطلاع على مستودع عملي كامل يحتوي على لقطات اصطناعية غير سليمة وسليمة لسجل عناوين بلدي جرى التحقق منها في GitHub Actions.

## الترخيص

مرخّص ترخيصًا مزدوجًا بموجب `AGPL-3.0-only OR LicenseRef-Commercial`. راجع [`LICENSE`](./LICENSE).

</div>
