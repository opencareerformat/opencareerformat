#!/usr/bin/env node
"use strict";

const { readJson, fragmentErrors, describe } = require("./review");
const args = process.argv.slice(2);
const usage = "Usage: node reference/validator/validate-fragment.js <definition-or-path> <file.json|->\n" +
  "Examples: achievement, openQuestions[], experience[].positions[].achievements[]";

try {
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
  } else {
    if (args.length !== 2) throw new Error(usage);
    const errors = fragmentErrors(args[0], readJson(args[1]));
    console.log("OCF 0.3 fragment " + args[0] + " (structure only): " + (errors.length ? "FAIL" : "PASS"));
    for (const error of errors) console.log(describe(error));
    console.log("Validate the complete file to check IDs, references and relationships.");
    if (errors.length) process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
