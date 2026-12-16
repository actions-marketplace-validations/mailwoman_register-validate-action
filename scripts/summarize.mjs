// SPDX-FileCopyrightText: Teffen Ellis and Mailwoman contributors
// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-Commercial

import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

function requireEnv(name) {
	const value = process.env[name]
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`)
	}
	return value
}

function appendOutput(key, value) {
	const outputPath = process.env.GITHUB_OUTPUT
	if (!outputPath) return
	const text = String(value ?? "")
	if (text.includes("\n")) {
		const delimiter = `EOF_${Date.now()}_${Math.random().toString(16).slice(2)}`
		appendFileSync(outputPath, `${key}<<${delimiter}\n${text}\n${delimiter}\n`, "utf8")
	} else {
		appendFileSync(outputPath, `${key}=${text}\n`, "utf8")
	}
}

function escapeCell(value) {
	return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ")
}

function formatNumber(value) {
	return Number(value ?? 0).toLocaleString("en-US")
}

function main() {
	const reportJsonPath = requireEnv("REPORT_JSON")
	const reportHtmlPath = requireEnv("REPORT_HTML")
	const reportName = process.env.REPORT_NAME || "register-qa-report"
	const diffGeojsonPath = process.env.DIFF_GEOJSON || ""
	const strict = process.env.STRICT === "true"

	const report = JSON.parse(readFileSync(reportJsonPath, "utf8"))

	const summary = report.summary ?? {}
	const completeness = report.completeness ?? {}
	const coordinates = report.coordinates ?? {}
	const duplicates = report.duplicates ?? {}
	const junk = report.junk ?? {}
	const provenance = report.provenance ?? {}

	const pass = Boolean(summary.pass)
	const verdict = pass ? "pass" : "fail"
	const errorCount = Number(summary.issueCounts?.errors ?? 0)
	const warningCount = Number(summary.issueCounts?.warnings ?? 0)

	const otherJunkCount =
		Number(junk.placeholderTokens ?? 0) +
		Number(junk.ancienneCommunePrefix ?? 0) +
		Number(junk.streetLocalityDuplicates ?? 0) +
		Number(junk.concatenationArtifacts ?? 0)

	const obligationFindingsCount = Array.isArray(provenance.obligationFindings)
		? provenance.obligationFindings.length
		: 0

	const lines = [
		`## Mailwoman ISO 19160-3 Register Audit: \`${reportName}\``,
		"",
		`- **Verdict:** ${pass ? "PASS" : "FAIL"} (\`${verdict}\`, strict mode: \`${strict ? "on" : "off"}\`)`,
		`- **Source:** \`${escapeCell(provenance.detailDBPath ?? "unknown")}\``,
		`- **Audited at:** \`${escapeCell(summary.auditedAt ?? "unknown")}\``,
		`- **Issue categories:** ${errorCount} error(s), ${warningCount} warning(s)`,
		"",
		"| Check | Severity | Count |",
		"| --- | --- | ---: |",
		`| Total rows | Info | ${formatNumber(completeness.totalRecords)} |`,
		`| Valid WGS84 coordinates | Info | ${formatNumber(coordinates.valid)} |`,
		`| Null-island coordinates \`(0, 0)\` | Error | ${formatNumber(coordinates.nullIsland)} |`,
		`| Non-finite / missing coordinates | Error | ${formatNumber(coordinates.nonFinite)} |`,
		`| Out-of-range coordinates | Error | ${formatNumber(coordinates.outOfRange)} |`,
		`| Refused license obligations | Error | ${formatNumber(obligationFindingsCount)} |`,
		`| Stacked centroids (> ${formatNumber(duplicates.stackThreshold ?? 5)} distinct addresses) | Warning | ${formatNumber(duplicates.stackedPointsCount)} cluster(s) (${formatNumber(duplicates.stackedRecordsTotal)} rows) |`,
		`| Duplicate address pairs | Warning | ${formatNumber(duplicates.duplicatePairsCount)} |`,
		`| Missing street | Warning | ${formatNumber(completeness.missingStreetRaw)} |`,
		`| Missing house number | Warning | ${formatNumber(completeness.missingNumber)} |`,
		`| Missing postcode | Warning | ${formatNumber(completeness.missingPostcode)} |`,
		`| Header leaks | Warning | ${formatNumber(junk.headerLeaks)} |`,
		`| Other junk artifacts | Warning | ${formatNumber(otherJunkCount)} |`,
	]

	if (Array.isArray(summary.issues) && summary.issues.length > 0) {
		lines.push("", "### Recorded Issues", "", "| Code | Severity | Count | Message |", "| --- | --- | ---: | --- |")
		for (const issue of summary.issues) {
			lines.push(
				`| \`${escapeCell(issue.code)}\` | ${escapeCell(issue.severity)} | ${formatNumber(issue.count)} | ${escapeCell(issue.message)} |`
			)
		}
	}

	if (diffGeojsonPath && existsSync(diffGeojsonPath)) {
		const diffFeed = JSON.parse(readFileSync(diffGeojsonPath, "utf8"))
		const features = Array.isArray(diffFeed.features) ? diffFeed.features : []
		const counts = new Map()
		for (const feature of features) {
			const op = String(feature?.properties?.operation ?? "unknown")
			counts.set(op, (counts.get(op) ?? 0) + 1)
		}
		const breakdown =
			counts.size > 0
				? Array.from(counts.entries())
						.map(([op, count]) => `${op}: ${formatNumber(count)}`)
						.join(", ")
				: "no changes"
		lines.push(
			"",
			"### Snapshot Diff Feed",
			"",
			`- **GeoJSON features:** ${formatNumber(features.length)} (${breakdown})`
		)
	}

	lines.push(
		"",
		`Download artifact **\`${reportName}\`** for the self-contained HTML report (\`${reportName}.html\`) and machine-readable JSON (\`${reportName}.json\`).`,
		""
	)

	const markdown = lines.join("\n")
	const reportSummaryPath = join(dirname(reportJsonPath), `${reportName}.summary.md`)
	writeFileSync(reportSummaryPath, `${markdown}\n`, "utf8")

	const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY
	if (stepSummaryPath) {
		appendFileSync(stepSummaryPath, `${markdown}\n`, "utf8")
	} else {
		process.stdout.write(`${markdown}\n`)
	}

	appendOutput("verdict", verdict)
	appendOutput("report-html", reportHtmlPath)
	appendOutput("report-json", reportJsonPath)
	appendOutput("report-summary", reportSummaryPath)
	appendOutput("diff-geojson", diffGeojsonPath)
	appendOutput("error-count", String(errorCount))
	appendOutput("warning-count", String(warningCount))
}

main()
