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

// Service and board appointments at the same organization remain separate.
const civic = outline({
  schemaVersion: "0.3",
  service: [{ id: "ambulance", organization: "Fire Company", role: "EMT" }],
  governance: [{
    id: "board", organization: "Fire Company", role: "board-director", roleTitle: "Chair",
    dateRange: { start: { year: 2022 }, end: { present: true } },
    committees: ["Audit", "Risk"], context: "Volunteer agency", compensated: false, equity: true,
    achievements: [{ id: "plan", statement: "Reviewed the plan", longform: "Full story" }],
  }, { organization: "Foundation", role: "trustee", visibility: "private" }],
});
const civicView = (n, id) => inspect(civic, ["-level", String(n), "-filter", id]).text;
assert.match(civicView(0, "board"), /\[board\] Fire Company — Governance \[shared\]/);
assert.doesNotMatch(civicView(0, "board"), /Chair|2022/);
assert.match(civicView(1, "board"), /Chair — board-director \(2022–present\)/);
assert.doesNotMatch(civicView(1, "board"), /Audit|Reviewed|Compensated|Equity|Volunteer agency/);
assert.match(civicView(2, "board"), /Reviewed the plan[\s\S]*Audit, Risk[\s\S]*Volunteer agency[\s\S]*Compensated: no[\s\S]*Equity: yes/);
assert.doesNotMatch(civicView(2, "board"), /EMT|Full story/);
assert.match(civicView(4, "plan"), /Full story/);
assert.doesNotMatch(civicView(4, "ambulance"), /Governance/);
assert.match(civicView(2, "c"), /Foundation — Governance \[private\][\s\S]*trustee/);
assert.doesNotMatch(civicView(2, "c"), /Compensated|Equity/);

// Broad views advertise deeper branches without loading their contents.
const sectionNames = ["overview", "skills", "goals", "eligibility", "cautions", "questions"];
for (const name of sectionNames) assert(view(0).includes("[@" + name + "]"));
for (let level = 0; level <= 4; level++) {
  assert.doesNotMatch(view(level), /Every Friday|I stopped rewriting|parking garage|US — citizen|DISA STIG/);
  assert.doesNotMatch(view(level, "meridian"), /Every Friday|I stopped rewriting|parking garage/);
}
assert.doesNotMatch(view(1, "meridian"), /SOC 2 Type II|Direct reports:|Splunk/);
assert.match(view(2, "meridian-director"), /PHI for 2M\+ patients.*SOC 2 Type II/);
assert.match(view(2, "meridian-director"), /Team size: 18, Direct reports: 12/);
assert.match(view(2, "meridian-director"), /Splunk, CrowdStrike Falcon, AWS Security Hub, Terraform/);
assert.match(view(1, "@overview"), /Ten years in dedicated cybersecurity/);
assert.match(view(1, "@skills"), /DISA STIG/);
assert.match(view(1, "@skills"), /NIST 800-53/);
assert.match(view(1, "@goals"), /No travel above 25%/);
assert.match(view(1, "@eligibility"), /US — citizen/);
assert.match(view(1, "@eligibility"), /inactive.*2012–2022/);
assert.match(view(1, "@questions"), /SOC buildout/);
assert.match(view(1, "@cautions"), /flag officers/);
assert.doesNotMatch(view(4, "@skills"), /citizen|No travel above|Every Friday/);
assert.doesNotMatch(view(2, "mhs-friday-2027"), /Every Friday/);
assert.equal(view(3, "c.a.l"), view(3, "mhs-friday-2027"));
const sparse = outline({ schemaVersion: "0.3", experience: [{ name: "One", positions: [{
  title: "Lead", directReports: 0, reflections: [{ kind: "rating", value: 7, visibility: "public" },
    { kind: "note", text: "Other account" }],
}] }] });
assert.doesNotMatch(inspect(sparse, ["-level", "4"]).text, /@skills|Other account| - 7/);
assert.match(inspect(sparse, ["-level", "2"]).text, /Direct reports: 0/);
assert.match(inspect(sparse, ["-level", "3", "-filter", "a.a.a"]).text, / - 7/);
assert.doesNotMatch(inspect(sparse, ["-level", "4", "-filter", "a.a.a"]).text, /Other account/);

assert.match(view(0), /@eligibility.*select with -filter at level 1/);
assert.match(view(2, "meridian-director"), /mhs-friday-2028.*select with -filter at level 3/);
assert.match(view(1, "@eligibility"), /complete at level 1/);
assert.equal(view(1, "@eligibility"), view(3, "@eligibility"));

// The list supports discovery. Only the selected entry supplies its explanation.
const choices = outline({
  schemaVersion: "0.3",
  cautions: [
    { id: "scope", claim: "Company-wide ownership", reason: "Only one division.", reviewNote: "Keep the qualifier." },
    { claim: "National launch", reason: "Regional pilot." },
  ],
  openQuestions: Array.from({ length: 27 }, (_, i) => ({
    question: "Which cohort " + i + "?", context: "Background " + i,
    ...(i === 0 ? { reviewStatus: "superseded", supersededById: "later" } : {}),
    ...(i === 26 ? { id: "later" } : {}),
  })),
});
const select = (level, filter) => inspect(choices, ["-level", level, "-filter", filter]).text;
assert.match(select("1", "@cautions"), /@cautions.a.*Company-wide ownership/);
assert.doesNotMatch(select("1", "@cautions"), /division|pilot|qualifier/);
assert.equal(select("2", "@cautions.a"), select("2", "scope"));
assert.match(select("2", "scope"), /Only one division[\s\S]*Keep the qualifier/);
assert.doesNotMatch(select("2", "scope"), /National launch|Regional pilot/);
assert.match(select("2", "@cautions.b"), /Regional pilot/);
assert.match(select("1", "@questions"), /superseded/);
assert.match(select("1", "@questions"), /@questions.aa.*cohort 26/);
assert.doesNotMatch(select("1", "@questions"), /Background/);
assert.equal(select("2", "@questions.aa"), select("2", "later"));
assert.match(select("2", "@questions.aa"), /Background 26/);
assert.doesNotMatch(select("2", "@questions.aa"), /Background 0/);
assert.match(select("2", "@questions"), /Background 0[\s\S]*Background 26/);
assert.throws(() => select("2", "@questions.zz"));

const knowledge = outline({ schemaVersion: "0.3", sourceArtifacts: [
  { id: "memo", kind: "manual-note", capturedDate: { year: 2026 }, notes: "Private reminder" },
  { id: "older", kind: "resume", capturedDate: { year: 2026 }, artifactDate: { year: 2001 }, notes: "Other note" },
], talkingPoints: [{ id: "lesson", label: "Competing targets", statement: "Compare both measures",
  uses: ["coaching"], supportingItemIds: ["work"] }],
experience: [{ name: "First", spanning: [{ id: "work", statement: "Led team", supportingFacts: [
  { statement: "No reports", date: { year: 2021, month: 4 } },
  { statement: "Two reports", dateRange: { start: { year: 2022 }, end: { present: true } } },
] }] }] });
const read = (level, filter) => inspect(knowledge, ["-level", String(level), ...(filter ? ["-filter", filter] : [])]).text;
assert.match(read(0), /@sources/);
assert.match(read(0), /@talkingPoints/);
assert.doesNotMatch(read(4), /Private reminder|Compare both/);
assert.match(read(1, "@sources"), /manual-note.*memo.*2026/);
assert.doesNotMatch(read(1, "@sources"), /Private reminder/);
assert.match(read(2, "memo"), /Private reminder/);
assert.doesNotMatch(read(2, "@sources.a"), /Other note/);
assert.match(read(2, "older"), /2001[\s\S]*Captured: 2026/);
assert.match(read(1, "@talkingPoints"), /Competing targets.*coaching/);
assert.match(read(2, "lesson"), /Compare both measures[\s\S]*Supporting IDs: work/);
assert.match(read(3, "work"), /No reports \(2021-04\)[\s\S]*Two reports \(2022–present\)/);
