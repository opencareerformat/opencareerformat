"use strict";

// Isolated design trial. No published schema, index or validator is rewritten.
const { Ajv2020, addFormats } = require("../validator/dependencies");
const { createSemanticValidator } = require("../validator/semantic");
const { filterByVisibility } = require("../lib/visibility");
const { lint } = require("../cli/lint");
const index = require("./relationship-index");
const { idDefinitionPaths } = index;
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
const nonblank = { type: "string", pattern: "\\S" };
const { audiences, provenance, reviewStatus, reviewNote, reviewedBy, reviewedDate } = variant.properties;
defs.telling = {
  type: "object", additionalProperties: false, required: ["text"],
  properties: {
    text: nonblank, about: nonblank, visibility: { $ref: "#/$defs/visibilityPrivate" },
    audiences, provenance, reviewStatus, reviewNote, reviewedBy, reviewedDate,
  },
};
root.narratives = { type: "array", items: {
  type: "object", additionalProperties: false, required: ["id", "title", "variants"],
  properties: {
    id: nonblank, title: nonblank,
    variants: { type: "array", minItems: 1, items: { $ref: "#/$defs/telling" } },
    supportingItemIds: ids("Items the person connects to this story."),
  },
} };
// Follow defining paths only. File IDs, taxonomy codes and evidence pointers are not items.
// Preserve existing v0.3 links, including those on talking points without their own ID.
for (const { segments } of idDefinitionPaths) {
  let node = schema;
  for (const segment of segments) {
    node = segment === "*" ? node.items : node.properties[segment];
    if (node.$ref) node = defs[node.$ref.split("/").at(-1)];
  }
  if (node.properties.supportingItemIds) continue;
  node.properties.supportingItemIds = ids("Items connected to this entry. A link alone does not corroborate a claim.");
  node.dependentRequired = { ...node.dependentRequired, supportingItemIds: ["id"] };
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
// A deliberate omission is a complete alternative to a range, in any file role.
defs.dateRange = {
  oneOf: [defs.dateRange, {
    type: "object", required: ["withheld"], additionalProperties: false,
    properties: { withheld: { const: true } },
    description: "Dates deliberately withheld from this copy. Omit them when rendering.",
  }],
};

// Only inspect schema keywords. A record can itself have a field named "required".
// Leave open maps, provenance and vendor payloads alone.
function requireContent(node, fields = node.properties) {
  if (node.type === "object" && node.properties && !node.required && !node.anyOf && !node.oneOf) {
    node.minProperties = 1;
  }
  for (const key of node.required || []) {
    const field = fields?.[key];
    if (field?.type !== "string" || field.enum || field.const !== undefined) continue;
    // For alternatives, enforce nonblank text only in the branch that requires it.
    node.properties ??= {};
    node.properties[key] ??= { type: "string" };
    node.properties[key].pattern ??= "\\S";
  }
  for (const child of Object.values(node.properties || {})) requireContent(child);
  if (node.items) requireContent(node.items);
  for (const branch of [...(node.anyOf || []), ...(node.oneOf || [])]) {
    requireContent(branch, { ...fields, ...branch.properties });
  }
}
requireContent(schema);
for (const definition of Object.values(defs)) requireContent(definition);

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const structural = ajv.compile(schema);
const semantic = createSemanticValidator(index);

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
function visitPaths(doc, paths, visit) {
  function walk(value, path) {
    if (value == null) return;
    if (!path.length) return visit(value);
    const [key, ...rest] = path;
    if (key === "*") value.forEach(v => walk(v, rest));
    else walk(value[key], rest);
  }
  for (const { segments } of paths) walk(doc, segments);
}

function visitFacts(doc, visit) {
  visitPaths(doc, factPaths, visit);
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

// Filter tellings before projecting titles, about fields or full text.
function filteredCopy(doc, mode) {
  if (!["shared", "public"].includes(mode)) throw new Error("Unknown visibility mode");
  const { narratives = [], ...base } = doc;
  const copy = filterByVisibility(base, mode);
  const visible = structuredClone(narratives).filter(story => {
    story.variants = story.variants.filter(v =>
      v.visibility === "public" || (mode === "shared" && v.visibility === "shared"));
    return story.variants.length > 0;
  });
  if (visible.length) copy.narratives = visible;

  // v0.3 filtering knows neither the new ID path nor the links on a narrative.
  const kept = new Set();
  visitPaths(copy, idDefinitionPaths, item => kept.add(item.id));
  const removed = new Set();
  visitPaths(doc, idDefinitionPaths, item => {
    if (item.id && !kept.has(item.id)) removed.add(item.id);
  });
  function prune(value) {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      const rule = index.referenceFields[key];
      if (rule?.many && Array.isArray(child)) {
        value[key] = child.filter(id => !removed.has(id));
        if (!value[key].length) delete value[key];
      } else if (rule && rule.target !== "organization-key" && removed.has(child)) delete value[key];
      else prune(child);
    }
  }
  prune(copy);
  const retained = new Set((copy.sourceArtifacts || []).map(s => s.id));
  visitFacts(copy, f => {
    if (!f.sourceArtifactIds) return;
    f.sourceArtifactIds = f.sourceArtifactIds.filter(id => retained.has(id));
    if (!f.sourceArtifactIds.length) delete f.sourceArtifactIds;
  });
  return copy;
}

if (require.main === module) console.log(JSON.stringify(schema, null, 2));
module.exports = { trialCopy, validate, filteredCopy, sharedCopy: doc => filteredCopy(doc, "shared") };
