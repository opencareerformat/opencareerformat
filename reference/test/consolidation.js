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

const { checkAgainst } = require("../validator/review");
const sourceCopy = structuredClone(before);
const append = "/experience/0/spanning/0/supportingFacts/-";
assert.equal(checkAgainst(before, append, fact).valid, true);
const duplicate = checkAgainst(before, append, { ...fact, id: "years" });
assert.equal(duplicate.valid, false);
assert(duplicate.introduced.some(e => e.message.includes("duplicate local id")));
for (const sourceArtifactId of ["missing", "years"]) {
  const result = checkAgainst(before, append, { ...fact, sourceArtifactId });
  assert(result.introduced.some(e => e.message.includes("missing source-artifact")));
}
assert(checkAgainst(before, "/experience/0/spanning/0", before.experience[0].spanning[0]).valid);
const broken = checkAgainst(before, "/experience/0/spanning/0/id", "different");
assert(broken.introduced.some(e => e.message.includes("missing any-id")));
assert(checkAgainst(before, "/cautions/0/supersededById", "scope").introduced
  .some(e => e.message.includes("supersession cycle")));
assert(checkAgainst(before, "/experience/0/organizationRef", "unknown").introduced
  .some(e => e.message.includes("missing organization-key")));
assert(checkAgainst(before, "/openQuestions/-", { claim: "Wrong shape" }).introduced
  .some(e => e.keyword === "required"));
assert(checkAgainst(before, "/experience/0/spanning/0/supportingFacts", [
  { ...fact, id: "a" }, { ...fact, id: "a" },
]).introduced.some(e => e.message.includes("duplicate local id")));
const baseline = checkAgainst(invalid, append, fact);
assert.equal(baseline.valid, false);
assert.equal(baseline.introduced.length, 0);
assert.equal(baseline.remaining.length, baseline.startingErrorCount);
assert.deepEqual(before, sourceCopy);
for (const pointer of ["/experience/99", "/experience/01", "/unknown/path", "bad", "/a~2", "/__proto__/name"]) {
  assert.throws(() => checkAgainst(before, pointer, fact));
}
const contextualArgs = ["--against", file, "--at", "/cautions", "-"];
const check = run("validate-fragment.js", contextualArgs, '[{"claim":"private test"}]');
assert.equal(check.status, 0);
assert.equal(JSON.parse(check.stdout).valid, true);
assert(!check.stdout.includes("private test") && !check.stdout.includes("Maria"));
const bad = run("validate-fragment.js", contextualArgs, '[{"claim":"A","id":"dup"},{"claim":"B","id":"dup"}]');
assert.equal(bad.status, 1);
assert.equal(JSON.parse(bad.stdout).introduced[0].keyword, "ocfSemantic");
const malformed = run("validate-fragment.js", contextualArgs, "{");
assert.equal(malformed.status, 2);
assert(JSON.parse(malformed.stderr).error);

const { groups, related } = report.summary;
assert.deepEqual(groups.editedEvidence.map(i => report.changes[i].after), ["Mentored in 2025."]);
assert.equal(groups.openQuestions.length, 2);
assert.equal(groups.visibility.length, 1);
assert.equal(groups.review.length, 1);
assert(related.some(note => note.includes('cites "mentor"')));
assert.match(render(report), /Evidence edited: 1/);
const richer = structuredClone(before);
richer.experience[0].spanning[0].narrativeVariants.push({ statement: "Coached apprentices." });
richer.experience[0].spanning[0].supportingFacts = [];
richer.cautions.push({ claim: "Owned hiring." });
const summary = compare(before, richer).summary;
assert.equal(summary.groups.variants.length, 1);
assert.equal(summary.groups.removedEvidence.length, 1);
assert.equal(summary.groups.cautions.length, 1);
assert.deepEqual(Object.values(summary.groups).flat().sort(), [0, 1, 2]);

// A new tool must recover both private accounts without changing the old role.
const seven = require("../../spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json");
const eight = require("../../spec/examples/maria-reyes/maria-reyes-revision-8.ocf.json");
const milestones = compare(seven, eight);
assert.deepEqual(milestones.startingErrors, []);
assert.deepEqual(milestones.introduced, []);
assert.equal(milestones.summary.idMaintenance, 10);
assert.equal(milestones.changes.length, 4);
assert.deepEqual(milestones.summary.groups.identity.map(i => milestones.changes[i].path), ["/meta/version"]);
assert.deepEqual(milestones.summary.groups.other.map(i => milestones.changes[i].path), ["/meta/lastModified"]);
assert.deepEqual(milestones.summary.groups.addedEvidence.map(i => {
  const { path, after } = milestones.changes[i];
  assert(path.startsWith("/experience[#0]/positions[#0]/reflections["));
  assert.equal(after.visibility, "private");
  assert.equal(after.kind, "taking-stock");
  return after.date.year;
}), [2027, 2028]);
