#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const schema = require("../../v0.3/schema.json");

// Bounds, not guessed dates. Only compare ranges whose ordering is certain.
function bounds(d) {
  if (!Number.isInteger(d?.year) || d.present || (d.day != null && d.month == null)) return;
  const month = d.month ?? 1;
  if (!Number.isInteger(month) || month < 1 || month > 12) return;
  const last = new Date(Date.UTC(d.year, month, 0)).getUTCDate();
  if (d.day != null && (!Number.isInteger(d.day) || d.day < 1 || d.day > last)) return;
  return [Date.UTC(d.year, month - 1, d.day ?? 1),
    Date.UTC(d.year, (d.month ?? 12) - 1, d.day ?? (d.month == null ? 31 : last))];
}

function lint(doc) {
  if (doc?.schemaVersion !== "0.3") throw new Error("lint requires an OCF 0.3 file");
  const findings = [];
  const report = (path, rule, message, severity = "warning") => findings.push({ path, rule, severity, message });
  function visit(value, shape, path, rangeEnd = false) {
    if (!shape || value === null || typeof value !== "object") return;
    const ref = shape.$ref?.split("/").pop();
    if (ref) shape = schema.$defs[ref];
    if (!shape) return;
    if (ref === "partialDate") {
      if (value.present === true && !rangeEnd) report(path, "date.present", "Use present only at a range end.");
      if (value.day != null && value.month == null) report(path, "date.month", "A day needs a month.");
      else if (value.year != null && !bounds(value)) report(path, "date.calendar", "Check this calendar date.");
      const keys = value.present === true ? ["present"] : ["year", "month", "day"];
      if (Object.keys(value).some(k => !keys.includes(k))) report(path, "date.fields", "Check unexpected date fields.");
      return;
    }
    if (ref === "dateRange") {
      const start = bounds(value.start), end = bounds(value.end);
      if (start && end && start[0] > end[1]) report(path, "date.order", "Range ends before it starts.");
    }
    if (ref === "achievement" && !value.id?.trim?.()) {
      report(path, "achievement.id", "Consider assigning an ID on the next authorized revision.", "maintenance");
    }
    if (/^\/awards\/\d+$/.test(path) && !Object.keys(value).length) report(path, "award.empty", "Empty award.");
    for (const key of shape.required || []) {
      if (typeof value[key] === "string" && !value[key].trim()) report(path + "/" + key, "text.empty", "Required text is blank.");
    }
    // Only traverse declared schema fields. Opaque notes and extensions can use the same key names.
    if (Array.isArray(value)) {
      if (shape.items) value.forEach((v, i) => visit(v, shape.items, path + "/" + i));
      return;
    }
    for (const [key, child] of Object.entries(shape.properties || {})) {
      if (Object.hasOwn(value, key)) visit(value[key], child, path + "/" + key, ref === "dateRange" && key === "end");
    }
    if (typeof shape.additionalProperties === "object") {
      for (const key of Object.keys(value).sort()) {
        if (!Object.hasOwn(shape.properties || {}, key)) visit(value[key], shape.additionalProperties,
          path + "/" + key.replaceAll("~", "~0").replaceAll("/", "~1"));
      }
    }
  }
  visit(doc, schema, "");
  return findings;
}

if (require.main === module) {
  const [file, flag] = process.argv.slice(2);
  if (!file || file.startsWith("-") || process.argv.length > 4 || (flag !== undefined && flag !== "--json")) {
    console.error("Usage: lint <file.ocf.json> [--json]");
    process.exitCode = 2;
  } else {
    try {
      const results = lint(JSON.parse(fs.readFileSync(file, "utf8")));
      if (flag === "--json") console.log(JSON.stringify(results, null, 2));
      else if (!results.length) console.log("No advisory findings.");
      else for (const f of results) console.log(f.severity, f.rule, f.path, f.message);
    } catch (error) {
      console.error(error instanceof SyntaxError ? "Invalid JSON" : error.message);
      process.exitCode = 1;
    }
  }
}

module.exports = { lint, bounds };
