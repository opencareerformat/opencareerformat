#!/usr/bin/env node
"use strict";

const { createComparator } = require("./compare-engine.cjs");
const { readJson, documentErrors, describe } = require("./review");
const compare = createComparator({ schemaIndex: require("../schema-index.json"), documentErrors });

function render(report) {
  const lines = ["OCF 0.3 comparison (private, read-only)", "Starting file: " +
    (report.startingErrors.length ? "FAIL" : "PASS"), "Proposed file: " +
    (report.introduced.length || report.remaining.length ? "FAIL" : "PASS")];
  const childWarning = report.review.find(note => note.startsWith("External review child:"));
  if (childWarning) lines.push(childWarning);
  if (report.summary) {
    const labels = {
      identity: "Identity and lineage", addedEvidence: "Evidence added", editedEvidence: "Evidence edited",
      removedEvidence: "Evidence removed", variants: "Wording variants", visibility: "Visibility",
      review: "Review fields", openQuestions: "Open questions", cautions: "Cautions", other: "Other",
    };
    lines.push("", "Review summary (change rows)");
    for (const [key, rows] of Object.entries(report.summary.groups)) {
      if (rows.length) lines.push("  " + labels[key] + ": " + rows.length);
    }
    lines.push("  ID maintenance: " + report.summary.idMaintenance,
      "  Related wording and reference checks: " + report.summary.related.length);
  }
  function section(title, rows) {
    lines.push("", title + " (" + rows.length + ")");
    for (const row of rows) lines.push("  " + row);
  }
  section("New errors", report.introduced.map(describe));
  section("Pre-existing errors still present", report.remaining.map(describe));
  section("Errors no longer reported", report.cleared.map(describe));
  const value = v => v === undefined ? "(absent)" : JSON.stringify(v);
  section("Changes", report.changes.map(c =>
    c.kind + " " + c.path + ": " + value(c.before) + " -> " + value(c.after)));
  if (report.metadata?.length) section(
    report.metadata.every(item => !item.collection)
      ? "Metadata only: achievement IDs assigned" : "Metadata only: item IDs assigned",
    report.metadata.map(item => item.path));
  section("Open questions (removal alone does not establish resolution)", report.questions);
  section("Cautions and review or visibility changes", report.controls);
  section("Check related wording and references (advisory)", report.review.filter(note => note !== childWarning));
  lines.push("", "[#n] counts unmatched or unkeyed siblings from zero. Review unlinked text separately. Validation does not imply acceptance.");
  return lines.join("\n");
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const usage = "Usage: node reference/validator/compare.js <starting.json> <proposed.json>";
  try {
    if (args.length === 1 && args[0] === "--help") {
      console.log(usage);
    } else {
      if (args.length !== 2 || args.every(arg => arg === "-")) throw new Error(usage);
      const report = compare(readJson(args[0]), readJson(args[1]));
      console.log(render(report));
      if (report.introduced.length || report.remaining.length) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { compare, render };
