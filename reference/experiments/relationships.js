"use strict";

const { cases } = require("./narratives");
const { trialCopy, validate } = require("./draft");

// Extend the fictional director example without changing the narrative reading trials.
function director() {
  const doc = cases.growth();
  const role = doc.experience[0].positions[0];
  role.id = "service-director";
  role.reflections[0].supportingItemIds = ["latest"];
  role.achievements[0].narrativeVariants = [{
    id: "coaching", label: "Developing leads", statement: "I coached two leads who managed staff.",
    supportingItemIds: ["latest"],
  }];
  doc.openQuestions = [{ id: "when", question: "When did a lead first manage staff?",
    context: "The December snapshot gives an upper bound.", supportingItemIds: ["latest"] }];
  doc.cautions = [{ id: "scale", claim: "All 24 people reported directly to me.",
    reason: "The count included me. Six people reported directly to me.", supportingItemIds: ["latest"] }];
  doc.sourceArtifacts = ["staffing-note", "year-end-review"].map(id => ({
    id, kind: "manual-note", capturedDate: { year: 2022 }, visibility: "private",
  }));
  role.achievements[0].supportingFacts[2].sourceArtifactIds = doc.sourceArtifacts.map(s => s.id);
  return doc;
}

function handoff() {
  const doc = trialCopy(require("../../spec/examples/elena-park.ocf.json"));
  const reflection = doc.experience[0].positions[0].reflections.find(r => r.id === "report-then-and-now");
  reflection.supportingItemIds = ["rn-handoff"];
  return doc;
}

const examples = { ...cases, director, handoff };
if (require.main === module) {
  const name = process.argv[2];
  if (!Object.hasOwn(examples, name)) throw new Error("Choose " + Object.keys(examples).join(", "));
  const doc = examples[name]();
  const errors = validate(doc);
  if (errors.length) throw new Error(JSON.stringify(errors));
  console.log(JSON.stringify(doc, null, 2));
}
module.exports = examples;
