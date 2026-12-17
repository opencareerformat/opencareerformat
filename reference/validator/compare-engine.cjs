"use strict";

const { isDeepStrictEqual: equal } = require("node:util");
const quote = JSON.stringify;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const escape = key => key.replace(/~/g, "~0").replace(/\//g, "~1");

// Use IDs only in schema-defined collections. Duplicate and unkeyed entries
// must remain visible even when the starting document fails validation.
function entries(array, pattern, idPaths) {
  const counts = new Map();
  if (idPaths.has(quote([...pattern, "*"]))) {
    for (const item of array) {
      if (typeof item?.id === "string") counts.set(item.id, (counts.get(item.id) || 0) + 1);
    }
  }
  // Inserting an identified item must not shift every anonymous sibling.
  let anonymous = 0;
  return array.map(item => [
    counts.get(item?.id) === 1 ? "[id=" + quote(item.id) + "]" : "[#" + anonymous++ + "]", item,
  ]);
}

function inspect(doc, { idPaths, index, documentErrors }, original = doc) {
  const paths = new Map();
  const references = [];
  const controls = new Map();
  const wording = [];
  function visit(value, pattern, pointer, path) {
    paths.set(pointer, path);
    if (Array.isArray(value)) {
      entries(value, pattern, idPaths).forEach(([label, item], i) =>
        visit(item, [...pattern, "*"], pointer + "/" + i, path + label));
    } else if (object(value)) {
      for (const [key, item] of Object.entries(value)) {
        const child = path + "/" + escape(key);
        if (typeof item === "string" && !pattern.includes("extensions") &&
            ["statement", "shortStatement", "longform", "summary", "headline", "description",
              "text", "notes", "note", "claim", "context", "question"].includes(key)) {
          wording.push({ path: child, text: item });
        }
        if (["visibility", "reviewStatus", "reviewNote", "supersededById"].includes(key)) {
          controls.set(child, item);
        }
        const rule = Object.hasOwn(index.referenceFields, key) && index.referenceFields[key];
        if (rule && rule.target !== "organization-key") {
          for (const id of (Array.isArray(item) ? item : [item])) {
            if (typeof id === "string") references.push({ path: child, id });
          }
        }
        visit(item, [...pattern, key], pointer + "/" + escape(key), child);
      }
    }
  }
  visit(doc, [], "", "");
  const diagnostics = documentErrors(original);
  if (!Array.isArray(diagnostics)) throw new TypeError("documentErrors must return an array of diagnostics.");
  const errors = diagnostics.map(error => ({
    ...error, instancePath: paths.get(error.instancePath) || error.instancePath,
  }));
  return { errors, references, controls, wording };
}

// Align only an observed ID addition to an otherwise unchanged indexed record.
// Never assign an ID to either input or guess across a simultaneous rewrite.
function alignAddedIds(before, after, { idPaths }, metadata) {
  const aligned = structuredClone(before);
  function visit(old, next, pattern, path) {
    if (Array.isArray(old) && Array.isArray(next)) {
      const member = [...pattern, "*"];
      // Try nested additions on a copy. Accept the entire branch only if
      // stripping the new IDs would recover the exact original content.
      if (idPaths.has(quote(member))) {
        const existing = new Set(old.map(item => item?.id));
        const incoming = entries(next, pattern, idPaths);
        for (const [i, item] of old.entries()) {
          if (!object(item) || Object.hasOwn(item, "id") || !incoming[i]) continue;
          const [label, candidate] = incoming[i];
          if (!label.startsWith("[id=") || !candidate.id || existing.has(candidate.id)) continue;
          const trial = structuredClone(item);
          trial.id = candidate.id;
          const checkpoint = metadata.length;
          const entry = { path: path + label + "/id", id: candidate.id };
          if (!["achievements", "spanning"].includes(pattern.at(-1))) entry.collection = pattern.at(-1);
          metadata.push(entry);
          visit(trial, candidate, member, path + label);
          if (equal(trial, candidate)) old[i] = trial;
          else metadata.length = checkpoint;
        }
      }
      const right = new Map(entries(next, pattern, idPaths));
      for (const [label, item] of entries(old, pattern, idPaths)) {
        visit(item, right.get(label), member, path + label);
      }
    } else if (object(old) && object(next)) {
      for (const key of Object.keys(old)) {
        if (Object.hasOwn(next, key)) visit(old[key], next[key], [...pattern, key], path + "/" + escape(key));
      }
    }
  }
  visit(aligned, after, [], "");
  return aligned;
}

function createComparator({ schemaIndex, documentErrors }) {
  const version = schemaIndex?.schemaVersion;
  if (typeof version !== "string" || !version || !Array.isArray(schemaIndex.idDefinitionPaths) ||
      !object(schemaIndex.referenceFields)) {
    throw new TypeError("Expected a versioned OCF schema index.");
  }
  if (typeof documentErrors !== "function" || documentErrors.schemaVersion !== version) {
    throw new TypeError("documentErrors.schemaVersion must match the schema index (" + version + ").");
  }
  const idPaths = new Set(schemaIndex.idDefinitionPaths.map(({ segments }) => quote(segments)));
  const context = { index: schemaIndex, documentErrors, idPaths };
  return function compare(before, after) {
    if (before?.schemaVersion !== version || after?.schemaVersion !== version) {
      throw new Error("Both documents must match OCF " + version + ".");
    }
    return compareDocuments(before, after, context);
  };
}

// Classify schema paths while they are still segments. Display paths can
// contain arbitrary quoted IDs, including strings that look like field names.
function category(pattern, kind) {
  const [root, field] = pattern;
  if (pattern.includes("extensions")) return "other";
  if (root === "meta" && (!field || ["id", "version", "fileRole", "parentFileId", "parentVersion", "lineageNotes"].includes(field))) return "identity";
  if (pattern.at(-1) === "visibility") return "visibility";
  if (["reviewStatus", "reviewNote", "reviewedBy", "reviewedDate", "supersededById"].includes(pattern.at(-1))) return "review";
  if (root === "openQuestions" || root === "cautions") return root;
  if (pattern.some(key => ["narrativeVariants", "titleVariants", "positioningVariants"].includes(key))) return "variants";
  if (kind === "reordered") return "other";
  if (["experience", "projects", "education", "certifications", "service", "governance",
    "teaching", "speaking", "memberships", "patents", "publications", "mediaAppearances",
    "awards", "skills", "competencies", "languages", "sourceArtifacts"].includes(root)) {
    const entry = pattern.at(-1) === "*" && (pattern.length === 2 ||
      ["positions", "achievements", "spanning", "supportingFacts", "reflections",
        "projects", "history", "salesPerformance", "metrics"].includes(pattern.at(-2)));
    if (entry && kind === "added") return "addedEvidence";
    if (entry && kind === "removed") return "removedEvidence";
    return "editedEvidence";
  }
  return "other";
}

function compareDocuments(before, after, context) {
  const { idPaths } = context;
  const metadata = [];
  const aligned = alignAddedIds(before, after, context, metadata);
  const base = inspect(aligned, context, before);
  const proposal = inspect(after, context);
  const changes = [];
  const affected = new Set();
  const review = new Set();
  const controls = new Set();
  const questions = new Set();

  const groups = {
    identity: [], addedEvidence: [], editedEvidence: [], removedEvidence: [],
    variants: [], visibility: [], review: [], openQuestions: [], cautions: [], other: [],
  };
  const related = new Set();
  function flag(note) {
    related.add(note);
    review.add(note);
  }
  function record(pattern, change) {
    groups[category(pattern, change.kind)].push(changes.length);
    changes.push(change);
  }

  function diff(old, next, pattern, path) {
    if (equal(old, next)) return;
    // Record surrounding evidence even when a supporting fact has no ID.
    if (idPaths.has(quote(pattern))) {
      if (typeof old?.id === "string") affected.add(old.id);
      if (object(old) && object(next)) {
        for (const field of ["narrativeVariants", "titleVariants", "notes", "note"]) {
          if (next[field] !== undefined) flag(path + "/" + field);
        }
      }
    }
    if (pattern[0] === "cautions" && pattern.length === 2) controls.add(path);
    const kind = old === undefined ? "added" : next === undefined ? "removed" : "changed";
    if (pattern.length === 2 && pattern[0] === "openQuestions") {
      questions.add(kind + " " + path);
    }
    if ((Array.isArray(old) || old === undefined) && (Array.isArray(next) || next === undefined)
        && (old?.length || next?.length)) {
      const left = new Map(entries(old || [], pattern, idPaths));
      const right = new Map(entries(next || [], pattern, idPaths));
      const common = map => [...map.keys()].filter(k => left.has(k) && right.has(k));
      if (!equal(common(left), common(right))) {
        record(pattern, { kind: "reordered", path, before: common(left), after: common(right) });
      }
      for (const label of new Set([...left.keys(), ...right.keys()])) {
        diff(left.get(label), right.get(label), [...pattern, "*"], path + label);
      }
    } else if (object(old) && object(next)) {
      for (const field of new Set([...Object.keys(old), ...Object.keys(next)])) {
        diff(Object.hasOwn(old, field) ? old[field] : undefined,
          Object.hasOwn(next, field) ? next[field] : undefined,
          [...pattern, field], path + "/" + escape(field));
      }
    } else {
      record(pattern, { kind, path, before: old, after: next });
    }
  }
  diff(aligned, after, [], "");
  for (const path of new Set([...base.controls.keys(), ...proposal.controls.keys()])) {
    if (!equal(base.controls.get(path), proposal.controls.get(path))) controls.add(path);
  }
  if (after.meta?.fileRole === "third-party-working" && before.meta?.fileRole !== "third-party-working") {
    review.add("External review child: omissions do not request deletion. Apply only explicitly accepted changes to the master.");
    if (!after.meta.id || after.meta.id === before.meta?.id) review.add("Check the child's distinct meta.id.");
    if (!before.meta?.id || after.meta.parentFileId !== before.meta.id) review.add("Cannot match the child's parentFileId to the starting file.");
    if (before.meta?.version != null && after.meta.parentVersion !== before.meta.version) {
      review.add("Check the child's parentVersion against the starting revision.");
    }
  }
  for (const field of ["id", "fileRole"]) {
    if (!equal(before.meta?.[field], after.meta?.[field])) review.add("Check file identity: /meta/" + field);
  }
  for (const { path, id } of proposal.references) {
    if (affected.has(id)) flag(path + " cites " + quote(id));
  }
  // Flag verbatim reuse without suggesting that two similar claims are identical.
  const oldWording = new Map(base.wording.map(({ path, text }) => [path, text]));
  for (const change of changes) {
    const priorText = oldWording.get(change.path)?.trim();
    if (!priorText || priorText.length < 12) continue;
    for (const { path, text } of proposal.wording) {
      if (path !== change.path && text.includes(priorText)) {
        flag(path + " repeats earlier wording from " + change.path);
      }
    }
  }
  const prior = new Set(base.errors.map(error => quote(error)));
  const current = new Set(proposal.errors.map(error => quote(error)));
  return {
    startingErrors: base.errors,
    introduced: proposal.errors.filter(error => !prior.has(quote(error))),
    remaining: proposal.errors.filter(error => prior.has(quote(error))),
    cleared: base.errors.filter(error => !current.has(quote(error))),
    summary: { groups, idMaintenance: metadata.length, related: [...related] },
    changes, metadata, questions: [...questions], controls: [...controls], review: [...review],
  };
}

module.exports = { createComparator };
