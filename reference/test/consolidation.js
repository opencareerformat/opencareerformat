"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { fragmentErrors, documentErrors } = require("../validator/review");
const { compare, render } = require("../validator/compare");

const fact = { statement: "Mentored the 2024 cohort.", sourceArtifactId: "announcement", visibility: "public" };
const target = "experience[].spanning[].supportingFacts[]";
assert.deepEqual(fragmentErrors(target, fact), []);
assert.deepEqual(fragmentErrors("supportingFact", fact), []);
assert.deepEqual(fragmentErrors("experience[].positions[].achievements[]", { statement: "Mentored." }), []);
assert.deepEqual(fragmentErrors("cautions[]", { claim: "Owned the program." }), []);
assert.deepEqual(fragmentErrors("openQuestions[]", { question: "Which cohorts?" }), []);
assert(fragmentErrors(target, { ...fact, provenance: {} }).length);
assert(fragmentErrors("achievement", { text: "Wrong field." }).length);
assert(fragmentErrors("reflection", { kind: "other", date: "last year" }).length);
assert(fragmentErrors("achievement", { statement: "Test", reviewStatus: "confirmed" }).length);
assert.throws(() => fragmentErrors("experience[].missing[]", {}), /Unknown/);
assert.throws(() => fragmentErrors("__proto__", {}), /Unknown/);

const before = {
  schemaVersion: "0.3",
  person: { name: { renderAs: "Example" } },
  sourceArtifacts: [{ id: "announcement", kind: "other", capturedDate: { year: 2025 } }],
  experience: [{ name: "Linden", spanning: [{
    id: "mentor", statement: "Mentored apprentices.", supportingFacts: [fact],
    narrativeVariants: [{ statement: "Served as a mentor." }],
  }] }],
  talkingPoints: [{ id: "tp", statement: "Mentoring", supportingItemIds: ["mentor"] }],
  openQuestions: [{ id: "years", question: "Which years?" }, { question: "Which team?" }],
  cautions: [{ id: "scope", claim: "Managed the program." }],
};
assert.deepEqual(documentErrors(before), []);
const after = structuredClone(before);
after.experience[0].spanning[0].supportingFacts[0] = { ...fact, statement: "Mentored in 2025.", visibility: "private" };
after.cautions[0].reviewStatus = "do-not-use";
after.openQuestions.splice(0, 1, { id: "new", question: "How often?" });
const original = JSON.stringify([before, after]);
const report = compare(before, after);
assert.equal(JSON.stringify([before, after]), original);
assert.equal(report.introduced.length, 0);
assert.equal(report.questions.length, 2);
assert(report.questions.some(q => q.includes('removed /openQuestions[id="years"]')));
assert(report.controls.some(p => p.endsWith("/visibility")));
assert(report.controls.some(p => p.endsWith("/reviewStatus")));
assert(report.review.some(p => p.endsWith("/narrativeVariants")));
assert(report.review.some(p => p.includes('supportingItemIds cites "mentor"')));
assert.match(render(report), /Mentored the 2024 cohort.*Mentored in 2025/);
assert.equal(compare(before, before).changes.length, 0);
const revised = structuredClone(before);
revised.experience[0].spanning[0].statement = "Mentored two cohorts.";
revised.experience[0].notes = "Original draft: Mentored apprentices.";
assert(compare(before, revised).review.some(p => p.includes("notes repeats earlier wording")));
const inserted = structuredClone(before);
inserted.openQuestions.unshift({ id: "extra", question: "Who else?" });
assert.equal(compare(before, inserted).changes.length, 1);
inserted.openQuestions.reverse();
assert(compare(before, inserted).changes.some(change => change.kind === "reordered"));

const invalid = structuredClone(before);
invalid.openQuestions[0].unexpected = true;
invalid.cautions[0].id = "mentor";
const partial = structuredClone(invalid);
partial.cautions[0].id = "scope";
partial.sourceArtifacts = [];
partial.openQuestions.unshift({ id: "first", question: "Earlier?" });
const checked = compare(invalid, partial);
assert(checked.cleared.some(e => e.message.includes("duplicate local id")));
assert(checked.remaining.some(e => e.keyword === "additionalProperties"));
assert(checked.introduced.some(e => e.message.includes("missing source-artifact")));
assert.throws(() => compare(before, { schemaVersion: "0.2" }), /0.3/);

function run(script, args, input) {
  return spawnSync(process.execPath, [path.join(__dirname, "../validator", script), ...args],
    { input, encoding: "utf8" });
}
assert.equal(run("validate-fragment.js", [target, "-"], JSON.stringify(fact)).status, 0);
assert.equal(run("validate-fragment.js", ["achievement", "-"], "{}").status, 1);
assert.equal(run("validate-fragment.js", ["achievement", "-"], "{").status, 2);
const file = path.resolve(__dirname, "../../spec/examples/minimal-useful.ocf.json");
assert.equal(run("compare.js", [file, "-"], JSON.stringify(invalid)).status, 1);
const fixed = run("compare.js", ["-", file], JSON.stringify(invalid));
assert.equal(fixed.status, 0);
assert.match(fixed.stdout, /Starting file: FAIL\nProposed file: PASS/);
