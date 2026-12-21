"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { related } = require("../cli/related");
const examples = require("../experiments/relationships");
const { validate, filteredCopy } = require("../experiments/draft");
const validate03 = require("../validator/standalone.cjs");

for (const make of Object.values(examples)) assert.deepEqual(validate(make()), []);
const doc = examples.director();
const before = structuredClone(doc);
const inventory = related(doc, "latest");
for (const id of ["scale", "when", "director", "coaching", "looking-back"]) {
  assert.ok(inventory.includes("From supportingItemIds [" + id + "]"));
}
assert.match(inventory, /To sourceArtifactIds \[year-end-review\]/);
assert.match(inventory, /2022-12/);
assert.match(inventory, /Within \[service\]/);
assert.doesNotMatch(inventory, /upper bound|count included me|I coached two|I joined as|\[early\]/);
assert.match(related(doc, "service"), /Contains \[latest\]/);
assert.match(related(doc, "when"), /To supportingItemIds \[latest\]/);
assert.match(related(doc, "staffing-note"), /From sourceArtifactIds \[latest\]/);
assert.deepEqual(doc, before);
const reduced = filteredCopy(doc, "shared");
assert.deepEqual(validate(reduced), []);
assert.doesNotMatch(related(reduced, "service"), /latest|looking-back|staffing-note/);
assert.throws(() => related(reduced, "latest"), /unknown/);

const elena = examples.handoff();
assert.match(related(elena, "rn-handoff"), /From supportingItemIds \[report-then-and-now\]/);
assert.match(related(elena, "report-then-and-now"), /To supportingItemIds \[rn-handoff\]/);
assert.doesNotMatch(related(require("../../spec/examples/elena-park.ocf.json"), "rn-handoff"), /report-then-and-now/);
const tracks = examples.tracks();
const ambulance = related(tracks, "ambulance");
assert.match(ambulance, /\[care\]/);
assert.match(ambulance, /\[rescue\]/);
assert.doesNotMatch(ambulance, /\[governance\]|\[search\]|Riding the ambulance/);
assert.match(related(examples.teaching(), "case-1"), /\[targets\].*2 tellings[\s\S]*\[observe\].*1 telling/);
assert.match(related(examples.consulting(), "year-2021"), /\[practice\][\s\S]*\[interim-appointment\][\s\S]*\[chapter\]/);

// A single edge suffices. Even a cycle does not cause a transitive walk.
tracks.service[0].supportingItemIds = ["search"];
tracks.service[1].supportingItemIds = ["ambulance"];
assert.deepEqual(validate(tracks), []);
assert.match(related(tracks, "ambulance"), /To supportingItemIds \[search\]/);
tracks.service[0].supportingItemIds = ["missing"];
assert.ok(validate(tracks).length);
assert.match(related(tracks, "ambulance"), /not in this copy/);
delete tracks.service[0].supportingItemIds;
tracks.service[1].supportingItemIds = ["ambulance", "ambulance"];
assert.ok(validate(tracks).length);
tracks.service[1].id = "ambulance";
assert.throws(() => related(tracks, "ambulance"), /ambiguous/);

const role = doc.experience[0].positions[0];
role.supportingItemIds = ["director"];
role.achievements[0].supportingFacts[0].supportingItemIds = ["service-director"];
doc.sourceArtifacts[0].supportingItemIds = ["latest"];
assert.deepEqual(validate(doc), []);
delete role.reflections[0].id;
doc.narratives[0].supportingItemIds.pop();
assert.ok(validate(doc).some(e => e.keyword === "dependentRequired"));
const legacy = require("../experiments/records").lessons();
delete legacy.talkingPoints[0].id;
assert.ok(validate03(legacy));
assert.match(related(legacy, "case-0"), /From supportingItemIds \/talkingPoints\/0/);
legacy.talkingPoints[0].statement = "First\nsecond\x1b" + "x".repeat(120);
legacy.extensions = { "example.org": { id: "case-0", supportingItemIds: ["case-0"] } };
assert.doesNotMatch(related(legacy, "case-0"), /\x1b|\nsecond|x{100}/);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-related-"));
try {
  const file = path.join(dir, "trial.json");
  const input = JSON.stringify(before);
  fs.writeFileSync(file, input);
  const run = (args, stdin) => spawnSync(process.execPath,
    [path.resolve(__dirname, "../cli/inspect.js"), file, ...args], { encoding: "utf8", input: stdin });
  assert.equal(run(["--related", "--filter", "latest"]).stdout.trim(), inventory);
  assert.equal(run(["--interactive"], "inspect -filter latest -related\nquit\n").stdout.trim(), inventory);
  assert.equal(run(["-related"]).status, 1);
  assert.equal(run(["-filter", "latest", "-level", "1", "-related"]).status, 1);
  assert.equal(fs.readFileSync(file, "utf8"), input);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
