"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const script = path.resolve(__dirname, "../context/ocf-context.js");
const file = path.resolve(__dirname, "../../spec/examples/maria-reyes/maria-reyes-revision-8.ocf.json");
const original = fs.readFileSync(file, "utf8");
const master = JSON.parse(original);
function run(...args) {
  return spawnSync(process.execPath, [script, "focus", file, ...args], { encoding: "utf8" });
}
function read(...args) {
  const result = run(...args);
  assert.equal(result.status, 0, result.stderr);
  const view = JSON.parse(result.stdout);
  assert.equal(view.context.authoritative, false);
  assert.equal(view.context.source.version, "8");
  assert.equal(view.cautions.length, master.cautions.length);
  assert.equal(view.openQuestions.length, master.openQuestions.length);
  assert(!result.stdout.includes("parking garage"));
  return view.records;
}

const overview = read("0");
const role = overview.find(row => row.title === "Director of Cybersecurity");
assert(!role.summary);
assert(!JSON.stringify(overview).includes("mhs-friday"));
const [summary] = read("1", role.pointer);
assert.match(summary.summary, /healthcare/);
assert.equal(summary.available.reflections, 6);
const [index] = read("2", role.pointer);
assert(!JSON.stringify(index).includes("Every Friday"));
const notes = index.entries.filter(row => row.kind === "taking-stock");
assert.equal(notes.length, 2);
const pair = read("3", notes[0].id, notes[1].pointer);
assert.match(pair[0].text, /Every Friday/);
assert.match(pair[1].text, /stopped rewriting/);
assert(pair.every(row => row.visibility === "private" && row.ancestors.at(-1).title === role.title));

const [incident] = read("3", "mhs-ransomware-2024");
assert(incident.longform);
assert(incident.variants.every(v => !v.statement && !v.longform));
const [health] = read("4", "mhs-ransomware-healthcare-security");
assert.equal(health.expression.id, "mhs-ransomware-healthcare-security");
assert.equal(health.basis.statement, incident.statement);
assert(!JSON.stringify(health).includes("mhs-ransomware-interview-prep"));
const [federal, army] = read("3", "mhs-fedramp-security-operations-workstream", "army-cyber-leadership");
assert.match(federal.attribution.scope, /GRC director/);
assert.equal(army.ancestors[0].name, "United States Army");
assert.equal(read("3", federal.provenance.sourceArtifactId)[0].raw, undefined);
for (const args of [["0", "extra"], ["1"], ["5"], ["3", "unknown"], ["2", "/person"],
  ["4", "mhs-friday-2028"], ["3", "/experience/0/positions/0/compensation"]]) {
  const result = run(...args);
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, "");
}
assert.equal(fs.readFileSync(file, "utf8"), original);
