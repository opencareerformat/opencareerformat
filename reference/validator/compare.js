#!/usr/bin/env node
"use strict";

const { isDeepStrictEqual: equal } = require("node:util");
const { readJson, documentErrors, describe } = require("./review");
const index = require("../schema-index.json");
const idPaths = new Set(index.idDefinitionPaths.map(({ segments }) => JSON.stringify(segments)));
const quote = JSON.stringify;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const escape = key => key.replace(/~/g, "~0").replace(/\//g, "~1");

// Use IDs only in schema-defined collections. Duplicate and unkeyed entries
// must remain visible even when the starting document fails validation.
function entries(array, pattern) {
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

function inspect(doc) {
  const paths = new Map();
  const references = [];
  const controls = new Map();
  const wording = [];
  function visit(value, pattern, pointer, path) {
    paths.set(pointer, path);
    if (Array.isArray(value)) {
      entries(value, pattern).forEach(([label, item], i) =>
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
  const errors = documentErrors(doc).map(error => ({
    ...error, instancePath: paths.get(error.instancePath) || error.instancePath,
  }));
  return { errors, references, controls, wording };
}

function compare(before, after) {
  const base = inspect(before);
  const proposal = inspect(after);
  const changes = [];
  const affected = new Set();
  const review = new Set();
  const controls = new Set();
  const questions = new Set();

  function diff(old, next, pattern, path) {
    if (equal(old, next)) return;
    // Record surrounding evidence even when a supporting fact has no ID.
    if (idPaths.has(quote(pattern))) {
      if (typeof old?.id === "string") affected.add(old.id);
      if (object(old) && object(next)) {
        for (const field of ["narrativeVariants", "titleVariants", "notes", "note"]) {
          if (next[field] !== undefined) review.add(path + "/" + field);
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
      const left = new Map(entries(old || [], pattern));
      const right = new Map(entries(next || [], pattern));
      const common = map => [...map.keys()].filter(k => left.has(k) && right.has(k));
      if (!equal(common(left), common(right))) {
        changes.push({ kind: "reordered", path, before: common(left), after: common(right) });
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
      changes.push({ kind, path, before: old, after: next });
    }
  }
  diff(before, after, [], "");
  for (const path of new Set([...base.controls.keys(), ...proposal.controls.keys()])) {
    if (!equal(base.controls.get(path), proposal.controls.get(path))) controls.add(path);
  }
  for (const field of ["id", "fileRole"]) {
    if (!equal(before.meta?.[field], after.meta?.[field])) review.add("Check file identity: /meta/" + field);
  }
  for (const { path, id } of proposal.references) {
    if (affected.has(id)) review.add(path + " cites " + quote(id));
  }
  // Flag verbatim reuse without suggesting that two similar claims are identical.
  const oldWording = new Map(base.wording.map(({ path, text }) => [path, text]));
  for (const change of changes) {
    const priorText = oldWording.get(change.path)?.trim();
    if (!priorText || priorText.length < 12) continue;
    for (const { path, text } of proposal.wording) {
      if (path !== change.path && text.includes(priorText)) {
        review.add(path + " repeats earlier wording from " + change.path);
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
    changes, questions: [...questions], controls: [...controls], review: [...review],
  };
}

function render(report) {
  const lines = ["OCF 0.3 comparison (private, read-only)", "Starting file: " +
    (report.startingErrors.length ? "FAIL" : "PASS"), "Proposed file: " +
    (report.introduced.length || report.remaining.length ? "FAIL" : "PASS")];
  function section(title, rows) {
    lines.push("", title + " (" + rows.length + ")");
    for (const row of rows) lines.push("  " + row);
  }
  section("New errors", report.introduced.map(describe));
  section("Pre-existing errors still present", report.remaining.map(describe));
  section("Errors no longer reported", report.cleared.map(describe));
  const value = v => v === undefined ? "(absent)" : quote(v);
  section("Changes", report.changes.map(c =>
    c.kind + " " + c.path + ": " + value(c.before) + " -> " + value(c.after)));
  section("Open questions (removal alone does not establish resolution)", report.questions);
  section("Cautions and review or visibility changes", report.controls);
  section("Check related wording and references (advisory)", report.review);
  lines.push("", "[#n] counts unmatched or unkeyed siblings from zero. Review unlinked text separately. Validation does not imply acceptance.");
  return lines.join("\n");
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const usage = "Usage: node reference/validator/compare.js <starting.json> <proposed.json>";
  try {
    if (args.length === 1 && args[0] === "--help") {
      console.log(usage);
    } else {
      if (args.length !== 2 || args.every(arg => arg === "-")) throw new Error(usage);
      const report = compare(readJson(args[0]), readJson(args[1]));
      console.log(render(report));
      if (report.introduced.length || report.remaining.length) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { compare, render };
