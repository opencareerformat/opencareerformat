"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { inspect, outline } = require("../cli/inspect");
const script = path.resolve(__dirname, "../cli/inspect.js");
const file = path.resolve(__dirname, "../../spec/examples/maria-reyes/maria-reyes-revision-9.ocf.json");
const original = fs.readFileSync(file, "utf8");
const tree = outline(JSON.parse(original));
const view = (n, id) => inspect(tree, ["-level", String(n), ...(id ? ["-filter", id] : [])]).text;
assert.match(view(0), /\[utsa-ms\] University/);
assert.doesNotMatch(view(0), /Director of Cybersecurity|Every Friday/);
assert.match(view(1, "army"), /\[army-cyber\] Cyber Operations Specialist/);
assert.doesNotMatch(view(1, "army"), /Meridian|Trained and mentored/);
assert.equal(view(2, "army-cyber"), view(2, "f.a"));
assert.match(view(2, "army-cyber"), /Trained and mentored/);
assert.doesNotMatch(view(2, "meridian-director"), /Every Friday/);
assert.match(view(3, "mhs-friday-2027"), /Every Friday/);
assert.doesNotMatch(view(3, "mhs-friday-2027"), /I stopped rewriting/);
assert.match(view(3, "mhs-ransomware-2024"), /Healthcare security framing/);
assert.doesNotMatch(view(3, "mhs-ransomware-2024"), /Protected patient-care continuity/);
assert.match(view(4, "mhs-ransomware-healthcare-security"), /Protected patient-care continuity/);
assert.doesNotMatch(view(4, "mhs-ransomware-healthcare-security"), /Interview-prep framing/);
assert.throws(() => view(1, "missing-id"));
assert.throws(() => view(0, "army-cyber"));
assert.throws(() => view(5));
assert.throws(() => inspect([tree[0], tree[0]], ["-filter", "utsa-ms"]), /ambiguous/);
assert.match(inspect(Array(27).fill(tree[0]), []).text, /aa - /);
const session = spawnSync(process.execPath, [script, file, "--interactive"], {
  input: "inspect -level 0\ninspect -level 1 -filter f\ninspect -level 2 -filter a\nquit\n", encoding: "utf8",
});
assert.equal(session.status, 0, session.stderr);
assert(session.stdout.endsWith(view(2, "army-cyber") + "\n"));
const wrapper = spawnSync("python3", [path.resolve(__dirname, "../cli/ocf.py"), "inspect", file,
  "-level", "1", "-filter", "army"], { encoding: "utf8" });
assert.equal(wrapper.status, 0, wrapper.stderr);
assert.equal(wrapper.stdout, view(1, "army") + "\n");
assert.equal(fs.readFileSync(file, "utf8"), original);
