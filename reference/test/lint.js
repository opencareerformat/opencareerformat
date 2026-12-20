"use strict";
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { lint } = require("../cli/lint");
const example = require("../../spec/examples/minimal-useful.ocf.json");
const input = JSON.parse(JSON.stringify(example));
input.awards = [{}, { date: { year: 2024, month: 2, day: 29 } }, { date: { year: 2023, month: 2, day: 29 } },
  { date: { year: 2020, day: 4 } }, { date: { present: true } }, { date: { year: 2020, moth: 4 } },
  { dateRange: { start: { year: 2020, month: 6 }, end: { year: 2020 } } },
  { dateRange: { start: { year: 2020, month: 6 }, end: { year: 2020, month: 5 } } },
  { dateRange: { start: { present: true }, end: { present: true } } }];
input.person.name.renderAs = " ";
input.extensions = { "user.local": { awards: [{}], date: { present: true } } };
const before = JSON.stringify(input);
const findings = lint(input);
assert.deepEqual(findings.filter(f => f.severity === "warning").map(f => [f.path, f.rule]), [
  ["/person/name/renderAs", "text.empty"], ["/awards/0", "award.empty"], ["/awards/2/date", "date.calendar"],
  ["/awards/3/date", "date.month"], ["/awards/4/date", "date.present"], ["/awards/5/date", "date.fields"],
  ["/awards/7/dateRange", "date.order"], ["/awards/8/dateRange/start", "date.present"],
]);
assert.equal(findings.filter(f => f.severity === "maintenance").length, 1);
assert.equal(JSON.stringify(input), before);
assert.throws(() => lint({ schemaVersion: "0.4" }), /0.3/);
const cli = (...args) => spawnSync("python3", [path.resolve(__dirname, "../cli/ocf.py"), "lint", ...args], { encoding: "utf8" });
const file = path.resolve(__dirname, "../../spec/examples/minimal-useful.ocf.json");
const result = cli(file, "--json");
assert.equal(result.status, 0, result.stderr);
assert.deepEqual(JSON.parse(result.stdout), lint(example));
assert.equal(cli(file, "--fix").status, 2);
