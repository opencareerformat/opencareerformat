"use strict";

const fs = require("node:fs");
const schema = require("../../v0.3/schema.json");
const index = require("../schema-index.json");
const { Ajv2020, addFormats } = require("./dependencies");
const { validateSemantic } = require("./semantic");

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(schema);

function readJson(file) {
  const text = fs.readFileSync(file === "-" ? 0 : file, "utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON in " + JSON.stringify(file));
  }
}

function structuralErrors(validate, value) {
  if (validate(value)) return [];
  return validate.errors.map(({ instancePath, keyword, message, params }) => ({
    instancePath, keyword, message, params,
  }));
}

function documentErrors(doc) {
  if (doc?.schemaVersion !== "0.3" || index.schemaVersion !== "0.3") {
    throw new Error("Expected an OCF 0.3 document and the 0.3 semantic index.");
  }
  return [...structuralErrors(ajv.getSchema(schema.$id), doc), ...validateSemantic(doc)];
}

documentErrors.schemaVersion = schema.properties.schemaVersion.const;

// Check one proposed value against its real parent. Replacing the old value
// before validation avoids treating its own retained IDs as collisions.
function checkAgainst(master, at, value) {
  if (!at.startsWith("/") || /~(?![01])/.test(at)) {
    throw new Error("Expected a non-root JSON Pointer for --at");
  }
  const parts = at.slice(1).split("/").map(s => s.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (parts[0] === "schemaVersion") throw new Error("Cannot change the OCF version in a fragment check.");
  const starting = documentErrors(master);
  const proposed = structuredClone(master);
  let parent = proposed;
  for (const [i, key] of parts.entries()) {
    const last = i === parts.length - 1;
    if (Array.isArray(parent)) {
      if (last && key === "-") {
        parent.push(value);
        break;
      }
      if (!/^(0|[1-9][0-9]*)$/.test(key) || !Object.hasOwn(parent, key)) {
        throw new Error("Expected an existing array index or final /- to append.");
      }
    } else if (!parent || typeof parent !== "object" || (!last && !Object.hasOwn(parent, key))) {
      throw new Error("Missing or invalid parent at " + at);
    }
    if (last) {
      Object.defineProperty(parent, key, { value, writable: true, enumerable: true, configurable: true });
    } else {
      parent = parent[key];
    }
  }
  const errors = documentErrors(proposed);
  const prior = new Set(starting.map(error => JSON.stringify(error)));
  return {
    at, valid: errors.length === 0, startingErrorCount: starting.length,
    introduced: errors.filter(error => !prior.has(JSON.stringify(error))),
    remaining: errors.filter(error => prior.has(JSON.stringify(error))),
  };
}

// Resolve only known local definitions and property/item paths. Never compile
// user-provided schemas or resolve a URL supplied in a fragment.
function fragmentErrors(target, value) {
  let pointer = "";
  if (Object.hasOwn(schema.$defs, target)) {
    pointer = "/$defs/" + target;
  } else {
    let node = schema;
    for (const part of target.split(".")) {
      if (node.$ref) node = schema.$defs[node.$ref.slice("#/$defs/".length)];
      const key = part.replace(/\[\]$/, "");
      if (!node?.properties || !Object.hasOwn(node.properties, key)) {
        throw new Error("Unknown v0.3 fragment target: " + target);
      }
      node = node.properties[key];
      pointer += "/properties/" + key;
      if (part.endsWith("[]")) {
        if (!node.items) throw new Error("Expected an array at " + part);
        node = node.items;
        pointer += "/items";
      }
      if (node.$ref) pointer = node.$ref.slice(1);
    }
  }
  const validate = ajv.getSchema(schema.$id + "#" + pointer);
  if (!validate) throw new Error("Unsupported fragment target: " + target);
  return structuralErrors(validate, value);
}

function describe(error) {
  return (error.instancePath || "/") + " " + error.message +
    (error.params && Object.keys(error.params).length ? " " + JSON.stringify(error.params) : "");
}

module.exports = { readJson, documentErrors, fragmentErrors, checkAgainst, describe };
