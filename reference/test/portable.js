"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { validateSemantic } = require("../validator/semantic");
const { compare, render } = require("../validator/compare");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-consumer-"));

function copy(name) {
  fs.copyFileSync(path.resolve(__dirname, "../validator", name), path.join(dir, path.basename(name)));
}

// Load only the files copied so far, outside the checkout, without NODE_PATH.
function consume(fn, input) {
  const result = spawnSync(process.execPath, ["--no-global-search-paths", "-e",
    'const assert = require("node:assert/strict"); const input = require("node:v8").deserialize(require("node:fs").readFileSync(0)); (' +
    fn.toString() + ')(input);'], {
    cwd: dir, encoding: "utf8", input: require("node:v8").serialize(input), env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "" },
  });
  assert.equal(result.status, 0, result.stderr);
}

try {
  const master = {
    schemaVersion: "0.3", person: { name: { renderAs: "Example" } },
    meta: { id: "master", version: "7", fileRole: "candidate-master" },
    cautions: [{ id: "private-claim", claim: "Owned the entire program." }],
  };
  const child = {
    schemaVersion: "0.3", person: master.person,
    meta: { id: "review", fileRole: "third-party-working", parentFileId: "master", parentVersion: "7" },
    talkingPoints: [{ statement: "Scope to review", supportingItemIds: ["private-claim"] }],
  };
  const cases = [
    master, child, { ...child, meta: {} },
    { ...master, openQuestions: [{ id: "private-claim", question: "Scope?" }] },
    { ...master, experience: [{ name: "Example", organizationRef: "missing" }] },
    { ...master, talkingPoints: [{ statement: "Test", sourceArtifactId: "private-claim" }] },
    { ...master, cautions: [{ id: "a", claim: "A", supersededById: "b" },
      { id: "b", claim: "B", supersededById: "a" }] },
  ];
  copy("standalone-semantic.cjs");
  consume(({ cases, expected }) => {
    const semantic = require("./standalone-semantic.cjs");
    assert.equal(semantic.schemaVersion, "0.3");
    assert.deepEqual(cases.map(semantic.validateSemantic), expected);
    assert.deepEqual(expected.map(errors => errors.length), [0, 0, 1, 1, 1, 1, 1]);
    assert.throws(() => semantic.validateSemantic({ schemaVersion: "0.2" }), /0.3/);
  }, { cases, expected: cases.map(validateSemantic) });

  copy("compare-engine.cjs");
  consume(() => {
    const { createComparator } = require("./compare-engine.cjs");
    const schemaIndex = { schemaVersion: "test", referenceFields: {}, idDefinitionPaths: [{ segments: ["items", "*"] }] };
    let calls = 0;
    function documentErrors(doc) {
      calls++;
      return doc.items[0].flag ? [{ instancePath: "/items/0", keyword: "custom", message: "check" }] : [];
    }
    assert.throws(() => createComparator({ schemaIndex, documentErrors }), /schemaVersion/);
    documentErrors.schemaVersion = "other";
    assert.throws(() => createComparator({ schemaIndex, documentErrors }), /schemaVersion/);
    documentErrors.schemaVersion = "test";
    const compare = createComparator({ schemaIndex, documentErrors });
    const before = { schemaVersion: "test", items: [{ id: "one" }] };
    assert.throws(() => compare(before, { schemaVersion: "other" }), /test/);
    assert.equal(calls, 0);
    const report = compare(before, { schemaVersion: "test", items: [{ id: "one", flag: true }] });
    assert.equal(report.introduced[0].instancePath, '/items[id="one"]');
    assert.equal(calls, 2);
  }, {});

  copy("standalone.cjs");
  copy("standalone-formats.cjs");
  copy("../schema-index.json");
  copy("prepare-revision.cjs");
  consume(master => {
    const { prepareRevision } = require("./prepare-revision.cjs");
    const schemaIndex = require("./schema-index.json");
    const options = { schemaIndex, authorized: true };
    const { document, metadata } = prepareRevision(master, options);
    assert.equal(metadata.length, 10);
    assert.equal(prepareRevision(document, options).metadata.length, 0);
    assert.deepEqual(require("./standalone-semantic.cjs").validateSemantic(document), []);
  }, require("../../spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json"));

  const report = compare(master, child);
  assert.match(render(report), /omissions do not request deletion/);
  assert.equal(report.introduced.length, 0);
  assert(report.changes.some(change => change.kind === "removed"));
  assert(!report.review.some(note => note.includes("parentVersion")));
  const stale = { ...child, meta: { ...child.meta, id: "master", parentVersion: "6", parentFileId: "other" } };
  const warnings = compare(master, stale).review.join("\n");
  for (const field of ["distinct meta.id", "parentVersion", "parentFileId"]) assert(warnings.includes(field));
  const invalid = { ...master, person: {}, cautions: [...master.cautions, ...master.cautions] };
  // Run the published adapter verbatim so the documented copy-only workflow stays tested.
  const guide = fs.readFileSync(path.resolve(__dirname, "../validator/README.md"), "utf8");
  const adapter = guide.split("## Portable Node modules")[1].split("```js\n")[1].split("```")[0];
  fs.writeFileSync(path.join(dir, "adapter.cjs"), adapter);
  consume(({ master, child, invalid, expected }) => {
    const compare = require("./adapter.cjs");
    assert.deepEqual([compare(master, child), compare(master, invalid)], expected);
  }, { master, child, invalid, expected: [report, compare(master, invalid)] });
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
