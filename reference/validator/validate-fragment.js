#!/usr/bin/env node
"use strict";

const { readJson, fragmentErrors, checkAgainst, describe } = require("./review");
const args = process.argv.slice(2);
const contextual = args[0] === "--against";
const usage = "Usage: node reference/validator/validate-fragment.js <definition-or-path> <file.json|->\n" +
  "   or: node reference/validator/validate-fragment.js --against <master.json> --at <json-pointer> <file.json|->\n" +
  "Examples: achievement, openQuestions[], experience[].positions[].achievements[]";

try {
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
  } else if (contextual) {
    if (args.length !== 5 || args[2] !== "--at" || args[1] === "-") throw new Error(usage);
    const result = checkAgainst(readJson(args[1]), args[3], readJson(args[4]));
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
  } else {
    if (args.length !== 2) throw new Error(usage);
    const errors = fragmentErrors(args[0], readJson(args[1]));
    console.log("OCF 0.3 fragment " + args[0] + " (structure only): " + (errors.length ? "FAIL" : "PASS"));
    for (const error of errors) console.log(describe(error));
    console.log("Use --against and --at to check IDs and references in a local file.");
    if (errors.length) process.exitCode = 1;
  }
} catch (error) {
  console.error(contextual ? JSON.stringify({ error: error.message }) : error.message);
  process.exitCode = 2;
}
