"use strict";

// Synthetic cases. Build disposable copies only, never edit either worked example.
const fs = require("node:fs");
const path = require("node:path");
const base = { schemaVersion: "0.3", person: { name: { renderAs: "Example" } } };
function wording() {
  const doc = structuredClone(require("../../spec/examples/elena-park.ocf.json"));
  delete doc.meta.lastModified;
  const role = doc.experience[0].positions[0];
  const handoff = role.achievements.find(a => a.id === "rn-handoff");
  handoff.narrativeVariants = [
    { id: "v1", label: "Original resume", statement: "Give report to the incoming nurse at shift change.",
      provenance: { source: "authored", date: "2025-05-12" }, visibility: "private" },
    { id: "v2", label: "Day shift application", statement: "Prioritize outstanding actions during shift handoffs.",
      provenance: { source: "llm-suggested", date: "2027-01-12" }, reviewStatus: "user-confirmed",
      reviewNote: "I chose this wording for the day shift application only.", visibility: "private" },
  ];
  role.reflections.push({ id: "later", kind: "taking-stock", date: { year: 2028 },
    text: "I used to think report was my chance to describe my shift. Now I think about where the next nurse needs to start.",
    provenance: { source: "authored" }, visibility: "private" });
  return doc;
}

function scope() {
  const role = { title: "Service director", dateRange: { start: { year: 2019 }, end: { present: true } },
    achievements: [{ id: "service", kind: "responsibility", statement: "Led service operations.",
      supportingFacts: [
        { id: "early", date: { year: 2020, month: 1 }, statement: "Five on the team including me. No direct reports." },
        { id: "middle", date: { year: 2021, month: 6 }, statement: "Five direct reports. I don't remember total team size." },
        { id: "latest", date: { year: 2022, month: 12 }, statement: "Team of 24 including me. Six direct reports, two of whom managed staff." },
      ] }],
    reflections: [{ id: "looking-back", kind: "taking-stock", date: { year: 2025 },
      text: "I joined as a director to build the operation. I did the work myself at first. As we hired, I took on staff and eventually spent much of my week coaching team leads.", visibility: "private" }] };
  return { ...base, experience: [{ name: "Workshop", positions: [role] }] };
}

function lessons() {
  const experience = ["Orderly", "Warehouse", "Dispatch"].map((name, i) => ({ name, spanning: [{
    id: "case-" + i, statement: ["Sales earned credit on bookings while delivery was measured on returns.",
      "The packing desk counted boxes closed. Dispatch had to reopen boxes missing labels.",
      "Set up a joint review of repeat trips with the routing and delivery teams."][i],
  }] }));
  const point = (id, uses, statement) => ({ id, uses: [uses], statement,
    supportingItemIds: ["case-0", "case-1", "case-2"], visibility: "private" });
  return { ...base, experience, talkingPoints: [
    point("p1", "facilitating a disagreement", "I ask both groups what counts as a good day. A full order book can be a win upstairs and a pile of returns downstairs. It helps people stop blaming each other."),
    point("p2", "training a new lead", "I bring the two people who touch the same box into the room. Have each one walk the other through a shift. They spot details neither supervisor could see."),
    point("p3", "planning", "Before you reward boxes closed, ask what happens if dispatch has to open them all again. I want a target that works on both sides of the door."),
  ] };
}

module.exports = { wording, scope, lessons };
if (require.main === module) {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "ocf-cases-"));
  for (const [key, make] of Object.entries(module.exports)) {
    fs.writeFileSync(path.join(dir, key + ".json"), JSON.stringify(make(), null, 2) + "\n");
  }
  console.log(dir);
}
