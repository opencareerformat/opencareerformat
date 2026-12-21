"use strict";

const assert = require("node:assert/strict");
const { trialCopy, filteredCopy, validate } = require("../experiments/draft");
const { filterByVisibility } = require("../lib/visibility");
const validate03 = require("../validator/standalone.cjs");
const { toJsonResume } = require("../exporters/json-resume");
const { toLinkedInBundle } = require("../exporters/linkedin");
const { toRenderCv } = require("../exporters/rendercv");

const marker = { withheld: true };
const range = { start: { year: 2018 }, end: { year: 2019 }, visibility: "private" };
const item = () => ({ dateRange: structuredClone(range), visibility: "public" });
const source = {
  schemaVersion: "0.3", person: { name: { renderAs: "Example" } },
  experience: [{
    name: "Workshop", visibility: "public",
    // An employer's dates must not silently replace the withheld position dates.
    dateRange: { start: { year: 2010 }, end: { year: 2024 }, visibility: "public" },
    positions: [{
      ...item(), title: "Director",
      compensation: { visibility: "public", history: [item()] },
      salesPerformance: [item()], bookOfBusiness: [item()],
    }],
  }],
  mediaAppearances: [{ ...item(), title: "Operations interview" }],
  education: [{ ...item(), institution: "College", field: "Business" }],
};
const role = doc => doc.experience[0].positions[0];
function five(doc) {
  const p = role(doc);
  return [p, p.compensation.history[0], p.salesPerformance[0], p.bookOfBusiness[0], doc.mediaAppearances[0]];
}

assert.ok(validate03(source));
const legacy = filterByVisibility(source, "shared");
assert.equal(validate03(legacy), false);
assert.equal(validate03.errors.filter(e => e.params.missingProperty === "dateRange").length, 5);
const doc = trialCopy(source);
assert.deepEqual(validate(doc), []);
const before = structuredClone(doc);
for (const mode of ["shared", "public"]) {
  const copy = filteredCopy(doc, mode);
  assert.deepEqual(validate(copy), []);
  for (const entry of [...five(copy), copy.education[0]]) assert.deepEqual(entry.dateRange, marker);
  assert.doesNotMatch(JSON.stringify(copy), /2018|2019/);
  assert.deepEqual(filteredCopy(copy, mode), copy);
  assert.deepEqual(filteredCopy(copy, "public"), filteredCopy(doc, "public"));
  assert.deepEqual(copy.experience[0].dateRange, doc.experience[0].dateRange);

  // A portable OCF retains the decision. Each outward format omits the dates.
  copy.meta = { id: "example", fileRole: "export-ready" };
  assert.deepEqual(validate(copy), []);
  const json = toJsonResume(copy);
  const linkedin = toLinkedInBundle(copy);
  const render = toRenderCv(copy);
  assert.deepEqual(render.report.errors, []);
  for (const output of [JSON.stringify(json), linkedin, JSON.stringify(render.document)]) {
    assert.match(output, /Director/);
    assert.doesNotMatch(output, /withheld|2010|2018|2019|2024/i);
  }
  assert.equal(json.work[0].startDate, undefined);
  assert.equal(json.work[0].endDate, undefined);
}
assert.deepEqual(doc, before);

const defaults = structuredClone(doc);
for (const entry of five(defaults)) delete entry.dateRange.visibility;
for (const entry of five(filteredCopy(defaults, "shared"))) assert.equal(entry.dateRange.start.year, 2018);
for (const entry of five(filteredCopy(defaults, "public"))) assert.deepEqual(entry.dateRange, marker);

const alternate = structuredClone(doc);
const [, history, sales, book, media] = five(alternate);
history.year = 2021;
sales.period = "FY2021";
book.period = "Q1 2021";
media.date = { year: 2021 };
delete alternate.education[0].dateRange;
const projected = filteredCopy(alternate, "shared");
assert.deepEqual(validate(projected), []);
assert.equal(projected.education[0].dateRange, undefined);
assert.equal(five(projected)[1].year, 2021);
assert.equal(five(projected)[2].period, "FY2021");
assert.equal(five(projected)[3].period, "Q1 2021");
assert.deepEqual(five(projected)[4].date, { year: 2021 });
assert.ok(five(projected).every(entry => entry.dateRange.withheld));

const privateParent = structuredClone(doc);
role(privateParent).visibility = "private";
assert.deepEqual(filteredCopy(privateParent, "shared").experience[0].positions, []);
const imported = structuredClone(doc);
imported.meta = { id: "example", fileRole: "candidate-master" };
role(imported).dateRange = marker;
assert.deepEqual(validate(imported), []);
for (const invalid of [{}, { withheld: false }, { withheld: "true" }, { ...marker, start: range.start },
  { ...marker, end: range.end }, { ...marker, visibility: "private" }]) {
  role(imported).dateRange = invalid;
  assert.ok(validate(imported).length);
}
