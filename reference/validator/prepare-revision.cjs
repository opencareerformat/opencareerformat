"use strict";

const { randomUUID } = require("node:crypto");

// Run once on the complete working revision, after applying accepted edits.
// The caller owns authorization, validation, versioning, backups and the save.
function prepareRevision(master, { authorized, schemaIndex } = {}) {
  if (authorized !== true) throw new Error("An authorized master revision is required.");
  if (master?.schemaVersion !== "0.3" || schemaIndex?.schemaVersion !== "0.3") {
    throw new Error("Expected an OCF 0.3 master and matching schema index.");
  }
  if (master.meta?.fileRole !== undefined && master.meta.fileRole !== "candidate-master") {
    throw new Error("Expected a complete candidate master, not a child or working file.");
  }
  const document = structuredClone(master);
  const reserved = new Set();
  const missing = [];
  const paths = new Set(schemaIndex.idDefinitionPaths
    .filter(({ segments }) => ["achievements", "spanning"].includes(segments.at(-2)))
    .map(({ segments }) => JSON.stringify(segments)));
  if (!paths.size) throw new Error("No achievement definitions in schema index.");

  function visit(value, pattern, pointer) {
    if (typeof value === "string") {
      // Reserve even references to items outside this file. Never accidentally
      // satisfy a dangling reference or reuse a parent-lineage target.
      reserved.add(value);
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, [...pattern, "*"], pointer + "/" + i));
    } else if (value && typeof value === "object") {
      if (paths.has(JSON.stringify(pattern)) && !Object.hasOwn(value, "id")) {
        missing.push({ value, pointer });
      }
      for (const [key, child] of Object.entries(value)) {
        visit(child, [...pattern, key], pointer + "/" + key.replace(/~/g, "~0").replace(/\//g, "~1"));
      }
    }
  }
  visit(document, [], "");
  const metadata = missing.map(({ value, pointer }) => {
    let id;
    do {
      id = "ach-" + randomUUID();
    } while (reserved.has(id));
    reserved.add(id);
    value.id = id;
    return { path: pointer + "/id", id };
  });
  return { document, metadata };
}

module.exports = { prepareRevision };

if (require.main === module) {
  const fs = require("node:fs");
  const args = process.argv.slice(2);
  const usage = "Usage: node reference/validator/prepare-revision.cjs --authorized <working.json> <new-file.json>";
  try {
    if (args.length === 1 && args[0] === "--help") {
      console.log(usage);
    } else {
      if (args.length !== 3 || args[0] !== "--authorized") throw new Error(usage);
      const { readJson, documentErrors } = require("./review");
      const { document, metadata } = prepareRevision(readJson(args[1]), {
        authorized: true, schemaIndex: require("../schema-index.json"),
      });
      const errors = documentErrors(document);
      if (errors.length) {
        console.error(JSON.stringify({ errors }));
        process.exitCode = 1;
      } else {
        fs.writeFileSync(args[2], JSON.stringify(document, null, 2) + "\n", { flag: "wx", mode: 0o600 });
        console.log(JSON.stringify({ metadata }));
      }
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
