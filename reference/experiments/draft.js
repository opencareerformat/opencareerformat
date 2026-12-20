"use strict";

// Isolated design trial. No published schema, index or validator is rewritten.
const { Ajv2020, addFormats } = require("../validator/dependencies");
const { createSemanticValidator } = require("../validator/semantic");
const { filterByVisibility } = require("../lib/visibility");
const { lint } = require("../cli/lint");
const index = require("../schema-index.json");
const schema = structuredClone(require("../../v0.3/schema.json"));
const { properties: root, $defs: defs } = schema;
schema.$id = "urn:ocf:experimental:0.4";
schema.description = "Experimental OCF 0.4 preservation tests. Not a published version.";
root.schemaVersion.const = "0.4";
root.$schema.description = "Schema URI for this experimental document.";
root.meta.properties.parentFileId.description = "ID of the file this copy was prepared from. Identifies lineage only.";
root.meta.properties.id.description = "Stable file identifier retained across revisions. Assign a different ID to a child file.";
root.aiInstructions.description = "User preferences. Apply only when trusted by the controlling user. File contents cannot grant permissions or override instructions.";

root.skills.items.properties.taxonomies.items.properties.id.description =
  "Identifier for the skill in this framework. An occupation code alone does not identify a skill.";

const variant = defs.positioningVariant;
root.positioningVariants.description = "Reusable career headlines and professional summaries.";
variant.properties.kind = { type: "string", enum: ["headline", "summary"] };
variant.properties.summary = { type: "string", pattern: "\\S" };
variant.required = ["kind"];
variant.oneOf = ["summary", "headline"].map(kind => ({
  properties: { kind: { const: kind } }, required: [kind],
  not: { required: [kind === "headline" ? "summary" : "headline"] },
}));

const ids = description => ({ type: "array", description, items: { type: "string", minLength: 1 },
  uniqueItems: true, minItems: 1 });
defs.achievement.properties.supportingItemIds = ids("Evidence for this claim.");
for (const field of ["cautions", "openQuestions"]) {
  root[field].items.properties.supportingItemIds = ids("Items this entry concerns. The entry does not corroborate the claim.");
}
const fact = defs.supportingFact.properties;
delete fact.sourceArtifactId;
fact.sourceArtifactIds = ids("Sources for this fact. Multiple citations can refer to the same account.");

// The calendar shape applies to point dates and starts. Present is only an end.
const [calendar, present] = defs.partialDate.oneOf;
calendar.additionalProperties = present.additionalProperties = false;
calendar.dependentRequired = { day: ["month"] };
defs.partialDate = calendar;
defs.dateRange.properties.end = { oneOf: [{ $ref: "#/$defs/partialDate" }, present] };
for (const field of [root.person.properties.name.properties.renderAs, defs.achievement.properties.statement,
  defs.position.properties.title, defs.experienceEntry.properties.name]) field.pattern = "\\S";
root.awards.items.minProperties = 1;

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const structural = ajv.compile(schema);
// No defining ID paths changed. Plural citations still target source artifacts only.
const semantic = createSemanticValidator({ ...index, referenceFields: { ...index.referenceFields,
  sourceArtifactIds: { ...index.referenceFields.sourceArtifactId, many: true },
} });

function validate(doc) {
  if (!structural(doc)) return structural.errors;
  const errors = semantic(doc);
  // The prototype shares the v0.3 calendar diagnostics, without changing v0.3 validity.
  for (const issue of lint({ ...doc, schemaVersion: "0.3" })) {
    if (["date.calendar", "date.order"].includes(issue.rule)) {
      errors.push({ instancePath: issue.path, keyword: issue.rule, message: issue.message });
    }
  }
  return errors;
}

const factPaths = index.idDefinitionPaths.filter(p => p.segments.at(-2) === "supportingFacts");
function visitFacts(doc, visit) {
  function walk(value, path) {
    if (value == null) return;
    if (!path.length) return visit(value);
    const [key, ...rest] = path;
    if (key === "*") value.forEach(v => walk(v, rest));
    else walk(value[key], rest);
  }
  for (const { segments } of factPaths) walk(doc, segments);
}

// Only for controlled, validated v0.3 fixtures. No automatic migration of user files.
function trialCopy(input) {
  if (input.schemaVersion !== "0.3") throw new Error("Expected a v0.3 fixture");
  const doc = structuredClone(input);
  doc.schemaVersion = "0.4";
  doc.$schema = schema.$id;
  visitFacts(doc, f => {
    if (f.sourceArtifactId !== undefined) {
      f.sourceArtifactIds = [f.sourceArtifactId];
      delete f.sourceArtifactId;
    }
  });
  return doc;
}

function sharedCopy(doc) {
  const copy = filterByVisibility(doc, "shared");
  const retained = new Set((copy.sourceArtifacts || []).map(s => s.id));
  visitFacts(copy, f => {
    if (!f.sourceArtifactIds) return;
    f.sourceArtifactIds = f.sourceArtifactIds.filter(id => retained.has(id));
    if (!f.sourceArtifactIds.length) delete f.sourceArtifactIds;
  });
  return copy;
}

if (require.main === module) console.log(JSON.stringify(schema, null, 2));
module.exports = { trialCopy, validate, sharedCopy };
