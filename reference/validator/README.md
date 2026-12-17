# OCF Reference Validator

This directory contains the local OCF validator. It validates OCF JSON files
against `spec/schema.json` using AJV and JSON Schema 2020-12, then checks local
referential integrity using the compact index generated from the full schema.

The reference validator uses the pinned `ajv` and `ajv-formats` dependencies in
this directory, compiles with AJV strict mode disabled, and enforces the formats
implemented by `ajv-formats`. Other JSON Schema validators may treat `format`
keywords as annotations or report strict-mode warnings differently. Validation
loads the repository's local versioned schema copies; it does not need to fetch
the file's `$schema` URL from the network.

Prefer local validation. OCF files often contain private career data. Do not
upload a user's OCF file to a third-party validator unless the user explicitly
asks and understands the privacy implications.

## Install

From the repository root:

```bash
npm --prefix reference/validator ci
```

## Validate Examples

From the repository root:

```bash
node reference/validator/validate.js
```

With no file arguments, the validator checks every JSON file in `spec/examples/`.

## Validate Specific Files

From the repository root:

```bash
node reference/validator/validate.js path/to/file.ocf.json
```

You can pass multiple files:

```bash
node reference/validator/validate.js first.ocf.json second.ocf.json
```

## Warn On Unknown Fields

OCF tools should preserve fields they do not own during round-trip. The full
schema still uses `additionalProperties: false` in many places so typos and
unsupported fields are visible. When you are reviewing or migrating a real file
and want unknown fields reported without failing the whole run, use:

```bash
node reference/validator/validate.js --warn-unknown path/to/file.ocf.json
```

In this mode, `additionalProperties` violations are printed as warnings. Other
schema violations still fail validation.

## What Validation Means

Validation checks structure and file integrity: duplicate local IDs, dangling
local references, missing organization keys, and supersession cycles. References
that are explicitly allowed to resolve through a declared parent lineage cannot
be fully checked without loading that parent file.

A valid OCF file can still contain false claims, stale facts, private material,
or content that should not be exported or shared with a particular recipient.

Human review is still required before treating imported material as reviewed master content,
applying proposed updates, or using any externally facing output.

## Review a proposed OCF 0.3 revision

Run these local commands from the repository root after the validator dependencies
are installed. Comparison and fragment validation write only to the terminal.
Revision preparation explicitly creates a separate output file. Treat the output as private.
It can include sensitive values from both files.

### Check a fragment

Pass an exact v0.3 schema definition name or a property path from the document
root. Use `[]` for one array element. The second argument is a JSON file or
`-` for standard input.

```bash
printf '%s\n' '{"statement":"Mentored apprentices."}' | node reference/validator/validate-fragment.js achievement -
printf '%s\n' '{"question":"Which cohorts?"}' | node reference/validator/validate-fragment.js 'openQuestions[]' -
printf '%s\n' '{"statement":"Mentored the 2024 cohort.","visibility":"public","sourceArtifactId":"announcement"}' | node reference/validator/validate-fragment.js 'experience[].spanning[].supportingFacts[]' -
```

Other targets include `reflection`, `supportingFact`, `cautions[]` and
`experience[].positions[].achievements[]`. For a partial edit, check the resulting
complete item. Paths follow explicit schema properties and array items. For
a registry entry use its definition, such as `organization`. The check cannot
establish that a cited ID exists or that the surrounding document is valid.

### Check IDs and references against a local master

A model can supply just a proposed value and its destination. The script reads
the complete local OCF 0.3 file, inserts the value into an in-memory copy, and
runs the ordinary structural and semantic checks on both revisions. No files
are written. This is a dry run, not authorization to apply the change.

```bash
printf '%s\n' '{"id":"mentor","statement":"Mentored apprentices."}' | node reference/validator/validate-fragment.js --against spec/examples/minimal-useful.ocf.json --at /experience/0/positions/0/achievements/- -
```

Use a JSON Pointer with zero-based array indexes. The destination determines
the schema. A final `/-` appends to an existing array. An existing index replaces
that whole item, so retaining its ID is valid unless another item uses it.
A property path adds or replaces a field. For an absent collection, supply the
whole array at its property, such as `/cautions`. Intermediate parents must exist.
Check the destination against the intended revision before using an index.

Read the JSON result on stdout. `valid` describes the **entire proposed file**.
`startingErrorCount` counts diagnostics before the edit. `introduced` and
`remaining` distinguish new and pre-existing diagnostics by path, rule, and
details. Moving an invalid item can change its diagnostic path. Errors may
include private field names and IDs. The response omits the document itself.
Input and usage errors return JSON on stderr with exit code 2.

A check covers the supplied master and one proposed value. Pending additions
elsewhere are invisible until included in a review copy. References allowed
through parent lineage follow the [usual rules](../../spec/semantic-integrity.md).
An allowed unresolved reference does not verify the parent's contents.
Revalidate the complete combined revision before saving.

### Prepare an authorized master revision

After authorization and application of accepted edits, run this once on the
complete working revision, before final versioning and saving. A missing ID
does not trigger its own save. Never invoke this as part of a read, comparison,
export, or connector projection.

```bash
node reference/validator/prepare-revision.cjs --authorized working.json prepared.json
```

The command validates the result, writes only to a new file, and prints
`metadata` containing the assigned IDs and JSON Pointer paths. It refuses to
overwrite files. The flag records the caller's decision to run the write step.
It cannot establish the candidate's consent. Preserve the original backup
and apply the [normal save checks](../../spec/updating-an-ocf.md).

Connectors can copy [prepare-revision.cjs](prepare-revision.cjs) and call
`prepareRevision(working, { authorized: true, schemaIndex })` with the matching
v0.3 index. It returns `{ document, metadata }` without modifying the input.
The caller validates the full result and manages the save. Use the returned
copy through the rest of the revision. Each absent achievement ID receives
an opaque `ach-` UUID once. Reuse those IDs on subsequent revisions.
Never replace existing IDs or infer a link from similar wording.

### Compare complete files

```bash
node reference/validator/compare.js spec/examples/maria-reyes/maria-reyes-revision-6.ocf.json spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json
```

The first file is the starting revision. The second may be a proposed master
revision or a separate [review child](../../spec/updating-an-ocf.md#review-copy-identity).
A change labeled `removed` means absent from the second file. Never infer a
deletion request or a resolved issue solely from an omission. A third-party
child can omit entire sections. Check its distinct ID and parent lineage,
then revalidate accepted changes against the actual master.
The report runs structural and semantic checks on both, separates new, remaining,
and cleared diagnostics, and shows changes including old and new values. A
diagnostic is matched by location, rule, and error details. Check that the
revisions belong together even if both pass.

Within the same collection, unique local IDs identify items. `[#0]` denotes
the first sibling without a usable unique ID. These siblings match by position
among themselves. For an otherwise unchanged schema-indexed item at the same position,
a newly supplied ID appears in `metadata` separately from changes. This includes
nested additions, such as IDs on both an employer and its roles. Non-achievement
entries also name their `collection`. This recognition does not expand automatic
assignment beyond achievements. Reordering,
simultaneous rewriting and ID assignment, or moving an item between parents
can produce apparent edits or removal and addition. Report paths are for review,
not executable patches.

Review the highlighted questions, cautions, visibility, review fields, variants,
and references. The advisory list also checks selected prose fields outside
extensions for verbatim reuse of a changed field’s previous text (at least 12
characters). A removed question might have been resolved, moved, or dropped.
OCF 0.3 has no dedicated question resolution status. The tool cannot infer intent,
find every paraphrase, or authorize changes. Follow the
[consolidation prompt](../../prompts/consolidation.md) to reconcile these with
the candidate.

The fragment and comparison commands exit 0 on a passing fragment or proposed file, 1 on validation
failure, and 2 on input or usage errors. An invalid starting file remains visible
in the report even when the proposed file passes. Use the ordinary validator
for other schema versions.

## Portable Node modules

Copy the required files from the same OCF revision. Pin that revision along
with the schema version. No package install, network access, or repository
layout is required at runtime. Retain the applicable license notices.

| Task | Files to copy from this directory |
|---|---|
| Structural validation with formats | [standalone.cjs](standalone.cjs) and [standalone-formats.cjs](standalone-formats.cjs) together |
| Whole-document semantic checks only | [standalone-semantic.cjs](standalone-semantic.cjs) alone, with its rules and ID paths embedded |
| Comparison with your own validator | [compare-engine.cjs](compare-engine.cjs) and a matching [schema index](../schema-index.json) supplied by the caller |

Call `validateSemantic(document)` with a parsed OCF document of the declared
version. It returns an array of diagnostics, empty on success. Run structural
validation too. A semantic pass alone cannot establish that the file has a
valid shape. The semantic module rejects an absent or mismatched schema version.

For a complete example, place all five files in one folder with this CommonJS
module. The function passed to the engine may instead wrap an existing bundled
validator. It must synchronously return an array of errors for each document.
Use stable `instancePath` JSON Pointers, `keyword`, `message`, and optional
`params` so diagnostics compare consistently.

```js
const schemaIndex = require("./schema-index.json");
const structure = require("./standalone.cjs");
const semantic = require("./standalone-semantic.cjs");
const { createComparator } = require("./compare-engine.cjs");

if (structure.schemaVersion !== semantic.schemaVersion) {
  throw new Error("Mismatched OCF validators");
}

function documentErrors(doc) {
  const errors = structure(doc) ? [] : structure.errors.map(
    ({ instancePath, keyword, message, params }) => ({ instancePath, keyword, message, params })
  );
  return [...errors, ...semantic.validateSemantic(doc)];
}
documentErrors.schemaVersion = structure.schemaVersion;
module.exports = createComparator({ schemaIndex, documentErrors });
```

Call the returned function as `compare(before, after)`. It checks both version
declarations against the index before invoking your validator. The factory
requires `documentErrors.schemaVersion` to match `schemaIndex.schemaVersion`.
Declare the version your validator actually implements. The engine cannot
inspect a callback to prove it implements that version.

The report contains `startingErrors`, `introduced`, `remaining`, `cleared`,
`changes`, `metadata`, `questions`, `controls`, and advisory `review` notes. Keep reports
private. The engine never applies changes. The existing `compare.js` CLI
and its `compare` and `render` exports use the repository's default adapter.

### Portable review summary

The additive `summary.groups` object maps each category to zero-based indexes
into `changes`. For example, `report.summary.groups.addedEvidence.map(i => report.changes[i])`
returns the added evidence rows. The CLI displays lengths of nonempty groups.
Every row belongs to one group. Counts describe rows, not distinct claims.

- `identity` covers file identity, version and lineage. `other` includes routine timestamps, opaque extensions and unclassified edits.
- `addedEvidence`, `editedEvidence` and `removedEvidence` describe changes to career records, including private recollections. A new entry counts once even when it contains several fields. A field edit within an existing entry counts separately.
- `visibility` and `review` take priority for individual control fields, followed by `openQuestions`, `cautions` and `variants`. Look inside added or removed objects for embedded controls. The existing `controls` list also flags nested visibility changes.

`summary.idMaintenance` counts the separate metadata rows. `summary.related`
contains advisory wording and reference checks drawn from `review`. Neither
adds to the change count. An edit need not be a factual correction. A removed
question need not be answered. Check lineage before interpreting omissions.

Maintainers regenerate the validators with `node tools/generate-schema-index.js`
followed by `node reference/validator/generate-standalone.js` from the repository
root. The build uses the pinned development environment. The reference tests
exercise the copied modules outside the checkout.
