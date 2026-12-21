"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { inspect, outline } = require("../cli/inspect");
const { filterByVisibility } = require("../lib/visibility");
const { validateSemantic } = require("../validator/semantic");
const validate03 = require("../validator/standalone.cjs");
const { trialCopy, validate, sharedCopy, filteredCopy } = require("../experiments/draft");
const records = require("../experiments/records");

function assertV03(doc) {
  assert.ok(validate03(doc), JSON.stringify(validate03.errors));
  assert.deepEqual(validateSemantic(doc), []);
}
function view(doc, level, id) {
  return inspect(outline(doc), ["-level", String(level), "-filter", id]).text;
}
for (const make of Object.values(records)) {
  const doc = make();
  assertV03(doc);
  assertV03(filterByVisibility(doc, "shared"));
  assert.deepEqual(validate(trialCopy(doc)), []);
}
const elena = records.wording();
assert.match(view(elena, 4, "v1"), /authored.*2025-05-12/);
assert.match(view(elena, 4, "v2"), /llm-suggested.*2027-01-12[\s\S]*application only/);
assert.match(view(elena, 4, "v2"), /Confirm permission before public use/);
assert.doesNotMatch(view(elena, 3, "rn-handoff"), /application only|2027-01-12/);
assert.match(view(elena, 3, "later"), /Provenance — authored/);
assert.doesNotMatch(JSON.stringify(filterByVisibility(elena)), /Prioritize outstanding|my chance|day shift application/);
assert.doesNotMatch(JSON.stringify(filterByVisibility(elena, "public")), /Begin each shift handoff/);
const scope = records.scope();
assert.match(view(scope, 3, "service"), /No direct reports.*2020-01[\s\S]*2021-06[\s\S]*2022-12/);
const lessons = records.lessons();
assert.match(view(lessons, 2, "p3"), /target that works.*[\s\S]*case-0, case-1, case-2/);
assert.doesNotMatch(view(lessons, 2, "p3"), /blaming|supervisor/);
assert.doesNotMatch(JSON.stringify(filterByVisibility(lessons)), /blaming|supervisor|target that works/);

// The draft accepts current examples after explicit trial conversion.
const examples = path.resolve(__dirname, "../../spec/examples");
function checkDirectory(dir) {
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, file.name);
    if (file.isDirectory()) checkDirectory(full);
    else if (full.endsWith(".json")) {
      const doc = JSON.parse(fs.readFileSync(full, "utf8"));
      if (doc.schemaVersion === "0.3") assert.deepEqual(validate(trialCopy(doc)), [], file.name);
    }
  }
}
checkDirectory(examples);

const handoff = doc => doc.experience[0].positions[0].achievements.find(a => a.id === "rn-handoff");
const doc = trialCopy(elena);
handoff(doc).supportingItemIds = ["report-then-and-now"];
doc.positioningVariants = [
  { kind: "headline", headline: "Registered nurse" },
  ...["Handoff", "Teaching"].map((label, i) => ({
    kind: "summary", id: "summary-" + i, label, audiences: ["nursing"],
    summary: i ? "I teach discharge instructions." : "I start with outstanding actions.",
    supportingItemIds: [i ? "rn-teaching" : "rn-handoff"],
  })),
];
assert.deepEqual(validate(doc), []);
assert.equal(validate03({ ...doc, schemaVersion: "0.3" }), false);
assert.equal(handoff(sharedCopy(doc)).supportingItemIds, undefined);
assert.deepEqual(validate(sharedCopy(doc)), []);
function reject(base, mutate) {
  const copy = structuredClone(base);
  mutate(copy);
  assert.ok(validate(copy).length, "expected draft validation failure");
}
// Structure only: optional metadata counts, and partial records need no invented details.
const partial = trialCopy({
  schemaVersion: "0.3",
  person: { name: { renderAs: "李" }, contacts: [{ kind: "phone", value: "+81 (0)3 1234 5678" }] },
  awards: [{ description: "Recognized for handling the acquisition." }],
  patents: [{ number: "Example-1" }],
  interests: [{ visibility: "private" }],
  extensions: { "example.org": {} },
});
assert.deepEqual(validate(partial), []);
for (const key of ["awards", "patents", "interests"]) reject(partial, d => { d[key] = [{}]; });
reject(partial, d => { d.person.name.renderAs = " \t"; });
reject(partial, d => { d.person.contacts[0].value = "\n"; });
reject(partial, d => { d.skills = [{ name: "" }]; });
reject(partial, d => { d.positioningVariants = [{ kind: "headline", headline: " " }]; });
const roleOf = d => d.experience[0].positions[0];
reject(doc, d => { roleOf(d).patents = [{}]; });
reject(doc, d => { roleOf(d).title = " "; });
reject(doc, d => { handoff(d).statement = " "; });
reject(doc, d => { handoff(d).narrativeVariants = [{ statement: " " }]; });
reject(doc, d => { roleOf(d).reflections.push({ kind: "rating", text: " " }); });
const rating = structuredClone(doc);
roleOf(rating).reflections.push({ kind: "rating", value: 0 });
assert.deepEqual(validate(rating), []);
reject(doc, d => delete d.positioningVariants[1].summary);
reject(doc, d => { d.positioningVariants[1].summary = " "; });
reject(doc, d => { d.positioningVariants[0].summary = "Extra"; });
reject(doc, d => { handoff(d).supportingItemIds = ["missing"]; });
reject(doc, d => { d.awards = [{ date: { year: 2025, month: 2, day: 29 } }]; });
reject(doc, d => { d.awards = [{ date: { present: true } }]; });
reject(doc, d => { d.awards = [{ dateRange: { start: { year: 2025 }, end: { year: 2024 } } }]; });
reject(doc, d => { d.awards = [{ date: { year: 2025, day: 3 } }]; });
reject(doc, d => { d.awards = [{ date: { year: 2025, moth: 3 } }]; });

const facts = d => d.experience[0].positions[0].achievements[0].supportingFacts;
scope.sourceArtifacts = ["old-resume", "private-note"].map((id, i) => ({
  id, kind: i ? "manual-note" : "resume", capturedDate: { year: 2025 }, visibility: i ? "private" : "shared",
}));
Object.assign(facts(scope)[2], { sourceArtifactId: "old-resume", visibility: "shared" });
assertV03(scope);
const revision = trialCopy(scope);
assert.deepEqual(facts(revision)[2].sourceArtifactIds, ["old-resume"]);
assert.equal(facts(scope)[2].sourceArtifactId, "old-resume");
facts(revision)[2].sourceArtifactIds.push("private-note");
revision.openQuestions = [{ id: "duration", question: "When did a lead first supervise staff?", supportingItemIds: ["latest"] }];
revision.cautions = [{ id: "scale", claim: "All 24 reported directly.", supportingItemIds: ["latest"] }];
assert.deepEqual(validate(revision), []);
const corrected = structuredClone(revision);
facts(corrected)[2].statement = "In December 2022 six reported directly. Two led staff from September 2022.";
corrected.openQuestions = [];
assert.deepEqual(corrected.cautions, revision.cautions);
assert.deepEqual(facts(corrected).slice(0, 2), facts(revision).slice(0, 2));
assert.deepEqual(validate(corrected), []);
reject(revision, d => { d.cautions[0].supportingItemIds = ["missing"]; });
reject(revision, d => { facts(d)[2].sourceArtifactIds = ["latest"]; });
reject(revision, d => { facts(d)[2].sourceArtifactIds.push("old-resume"); });
const shared = sharedCopy(revision);
assert.deepEqual(facts(shared)[0].sourceArtifactIds, ["old-resume"]);
assert.doesNotMatch(JSON.stringify(shared), /private-note|All 24 reported/);
assert.deepEqual(validate(shared), []);

// Compare an observation kept with the work with a recollection dated years later.
const retrospective = records.scope();
const position = retrospective.experience[0].positions[0];
position.reflections.push(...facts(retrospective).map(({ date, statement, id }) => ({
  id: "note-" + id, kind: "taking-stock", date: { year: 2025 },
  text: "In " + date.year + "-" + String(date.month).padStart(2, "0") + ": " + statement,
})));
delete position.achievements[0].supportingFacts;
assertV03(retrospective);
assert.match(view(retrospective, 3, "note-middle"), /2025[\s\S]*2021-06/);
assert.doesNotMatch(view(retrospective, 2, "a"), /2021-06/);

// The original wording remains available while the number is reconsidered.
const { compare } = require("../validator/compare");
const before = records.scope();
before.experience[0].positions[0].achievements[0].narrativeVariants =
  [{ id: "expanded", statement: "By December 2022 I had six direct reports." }];
const after = structuredClone(before);
facts(after)[2].statement = "Team of 24 including me. Seven direct reports, two of whom managed staff.";
const report = compare(before, after);
assert.equal(report.summary.groups.editedEvidence.length, 1);
assert.ok(report.summary.related.some(path => path.endsWith("/narrativeVariants")));
assert.equal(after.experience[0].positions[0].achievements[0].narrativeVariants[0].statement,
  "By December 2022 I had six direct reports.");

// A second reader gets only the serialized record, without the authoring session.
const { cases, read } = require("../experiments/narratives");
for (const make of Object.values(cases)) {
  const original = make();
  const saved = JSON.parse(JSON.stringify(original));
  assert.deepEqual(validate(saved), []);
  for (const mode of ["shared", "public"]) {
    const exported = filteredCopy(saved, mode);
    assert.deepEqual(validate(exported), []);
    assert.deepEqual(read(exported, "owner"), read(saved, mode));
  }
  assert.deepEqual(saved, original);
}

const tracks = cases.tracks();
assert.deepEqual(tracks.narratives.filter(n => n.supportingItemIds.includes("ambulance")).map(n => n.id),
  ["care", "rescue"]);
assert.deepEqual(tracks.narratives[2].supportingItemIds, ["board"]);
assert.deepEqual(read(tracks, "shared"), []);
assert.equal(read(tracks, "shared", "care"), null);
assert.equal(filteredCopy(tracks, "shared").narratives, undefined);

const teachingStories = cases.teaching().narratives;
const [first, second, third] = records.lessons().talkingPoints;
assert.deepEqual(teachingStories[0].supportingItemIds, teachingStories[1].supportingItemIds);
assert.deepEqual(teachingStories.map(n => n.variants.map(v => v.text)),
  [[first.statement, third.statement], [second.statement]]);
assert.deepEqual(read(cases.growth(), "shared", "director", 0).supportingItemIds, ["service"]);

const year = cases.consulting();
const story = year.narratives[0];
const [broad, interview, personal] = story.variants;
assert.deepEqual(read(year, "owner"), [{ id: story.id, title: story.title }]);
assert.deepEqual(read(year, "shared", story.id), [{ index: 0 }, { index: 1, about: interview.about }]);
assert.deepEqual(read(year, "shared", story.id, 1), { ...interview, supportingItemIds: story.supportingItemIds });
assert.equal(read(year, "public", story.id, 1), null);
assert.deepEqual(filteredCopy(year, "public").narratives[0].variants, [broad]);
assert.deepEqual(filteredCopy(year, "shared").narratives[0].variants, [broad, interview]);
assert.deepEqual(read(year, "owner", story.id, 2), { ...personal, supportingItemIds: story.supportingItemIds });
story.variants.reverse();
assert.deepEqual(read(year, "public", story.id), [{ index: 0 }]);
assert.equal(read(year, "public", story.id, 0).text, broad.text);
assert.equal(read(year, "shared", story.id, 0).about, interview.about);

const standalone = trialCopy({ schemaVersion: "0.3", person: { name: { renderAs: "Example" } } });
standalone.narratives = [{ id: "pivot", title: "Why I changed fields", variants: [{ text: "I missed teaching." }] }];
assert.deepEqual(validate(standalone), []);
assert.deepEqual(read(standalone, "public"), []);
reject(standalone, d => { d.narratives[0].variants = []; });
reject(standalone, d => { d.narratives[0].variants[0].text = " "; });
reject(standalone, d => { d.narratives[0].variants[0].about = 1; });
reject(standalone, d => { d.narratives[0].supportingItemIds = ["missing"]; });
reject(year, d => { d.narratives[0].id = "practice"; });
standalone.positioningVariants = [{ kind: "summary", summary: "Teacher", supportingItemIds: ["pivot"] }];
assert.deepEqual(validate(standalone), []);
assert.equal(sharedCopy(standalone).positioningVariants[0].supportingItemIds, undefined);
