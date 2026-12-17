"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const { prepareRevision } = require("../validator/prepare-revision.cjs");
const { compare, render } = require("../validator/compare");
const { documentErrors } = require("../validator/review");
const schemaIndex = require("../schema-index.json");
const options = { authorized: true, schemaIndex };
const file = path.resolve(__dirname, "../../spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json");
const original = fs.readFileSync(file, "utf8");
const maria = JSON.parse(original);
assert.throws(() => prepareRevision(maria), /authorized/);
assert.throws(() => prepareRevision(maria, { ...options, authorized: false }), /authorized/);
for (const fileRole of ["candidate-curated", "third-party-working", "export-ready"]) {
  assert.throws(() => prepareRevision({ ...maria, meta: { fileRole } }, options), /master/);
}

const { document: revision, metadata } = prepareRevision(maria, options);
assert.equal(metadata.length, 10);
assert.equal(new Set(metadata.map(entry => entry.id)).size, 10);
assert.deepEqual(documentErrors(revision), []);
const restored = structuredClone(revision);
for (const entry of metadata) {
  const parts = entry.path.split("/").slice(1, -1);
  const item = parts.reduce((value, key) => value[key], restored);
  assert.equal(item.id, entry.id);
  delete item.id;
}
assert.deepEqual(restored, maria);
const report = compare(maria, revision);
assert.equal(report.metadata.length, 10);
assert.deepEqual(report.changes, []);
assert.deepEqual(report.controls, []);
assert.match(render(report), /Metadata only: achievement IDs assigned \(10\)/);
assert.deepEqual(prepareRevision(revision, options), { document: revision, metadata: [] });
assert.deepEqual(maria, JSON.parse(original));

const mixed = structuredClone(revision);
mixed.person.summary = "A substantive edit";
assert.equal(compare(maria, mixed).changes.length, 1);
assert.equal(compare(maria, mixed).metadata.length, 10);
const changed = metadata[0].path.split("/").slice(1, -1).reduce((v, k) => v[k], mixed);
changed.statement = "Revised the account.";
assert.equal(compare(maria, mixed).metadata.length, 9);
assert(compare(maria, mixed).changes.some(c => c.after?.statement === changed.statement));
assert.deepEqual(prepareRevision(mixed, options).document, mixed);

// Every actual achievement location, including nested projects, with identical
// wording and unkeyed supporting facts and variants that must stay untouched.
const sample = { schemaVersion: "0.3", extensions: { custom: { achievements: [{ statement: "Opaque" }] } } };
const paths = schemaIndex.idDefinitionPaths.filter(({ segments }) =>
  ["spanning", "achievements"].includes(segments.at(-2)));
assert.equal(paths.length, 9);
for (const { segments } of paths) {
  let node = sample;
  for (const key of segments) {
    if (key === "*") node = node[0] ??= {};
    else node = node[key] ??= [];
  }
  Object.assign(node, { statement: "Same", narrativeVariants: [{ statement: "Alternate" }],
    supportingFacts: [{ statement: "Evidence" }] });
}
const result = prepareRevision(sample, options);
assert.equal(result.metadata.length, paths.length);
assert.equal(new Set(result.metadata.map(entry => entry.id)).size, paths.length);
assert.deepEqual(result.document.extensions, sample.extensions);
assert.deepEqual(result.document.projects[0].achievements[0].supportingFacts, [{ statement: "Evidence" }]);
assert.deepEqual(result.document.projects[0].achievements[0].narrativeVariants, [{ statement: "Alternate" }]);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-ids-"));
try {
  const output = path.join(dir, "revision.json");
  const run = (...args) => spawnSync(process.execPath, [
    path.resolve(__dirname, "../validator/prepare-revision.cjs"), ...args,
  ], { encoding: "utf8" });
  assert.equal(run(file, output).status, 2);
  assert(!fs.existsSync(output));
  const first = run("--authorized", file, output);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(JSON.parse(first.stdout).metadata.length, 10);
  const saved = fs.readFileSync(output, "utf8");
  assert.equal(run("--authorized", output, output).status, 2);
  assert.equal(fs.readFileSync(output, "utf8"), saved);
  const broken = structuredClone(maria);
  broken.openQuestions = [{ id: "mhs-soc-buildout", question: "Duplicate?" }];
  broken.talkingPoints = [{ statement: "Test", supportingItemIds: ["missing"] }];
  const input = path.join(dir, "broken.json");
  fs.writeFileSync(input, JSON.stringify(broken));
  const blocked = run("--authorized", input, path.join(dir, "blocked.json"));
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /duplicate local id/);
  assert.match(blocked.stderr, /missing any-id/);
  assert(!fs.existsSync(path.join(dir, "blocked.json")));
  assert.equal(fs.readFileSync(file, "utf8"), original);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

// The teaching revision adds IDs to parents and children together. The
// comparator recognizes maintenance without authorizing automatic new edits.
const eight = require("../../spec/examples/maria-reyes/maria-reyes-revision-8.ocf.json");
const nine = require("../../spec/examples/maria-reyes/maria-reyes-revision-9.ocf.json");
const maintenance = compare(eight, nine);
assert.deepEqual(documentErrors(nine), []);
assert.equal(maintenance.summary.idMaintenance, 17);
assert.deepEqual(maintenance.changes.map(c => c.path), ["/meta/version"]);
assert.match(render(maintenance), /Metadata only: item IDs assigned \(17\)/);
const ids = new Set();
for (const { segments } of schemaIndex.idDefinitionPaths) {
  let rows = [nine];
  for (const segment of segments) {
    rows = rows.flatMap(row => segment === "*" ? Object.values(row) :
      Object.hasOwn(row, segment) ? [row[segment]] : []);
  }
  for (const row of rows) {
    assert(row.id && !ids.has(row.id), segments.join("."));
    ids.add(row.id);
  }
}
assert.equal(ids.size, 74);
const rewrite = structuredClone(nine);
rewrite.experience[0].positions[0].title = "Different job";
const uncertain = compare(eight, rewrite);
assert(!uncertain.metadata.some(row => row.id === "meridian" || row.id === "meridian-director"));
assert(uncertain.changes.some(row => row.after?.id === "meridian"));
