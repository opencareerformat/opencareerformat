"use strict";

// Disposable fictional trials. The grouping choices here are explicit author decisions.
const fs = require("node:fs");
const path = require("node:path");
const records = require("./records");
const { trialCopy, filteredCopy } = require("./draft");

function example(name) {
  const markdown = fs.readFileSync(path.join(__dirname, "../../spec/examples", name + ".md"), "utf8");
  const fragment = JSON.parse(markdown.split("```json\n")[1].split("```")[0]);
  return { schemaVersion: "0.3", person: { name: { renderAs: "Example" } }, ...fragment };
}

function tracks() {
  const doc = trialCopy(example("emergency-services"));
  const [nursing, rescue, credential, board] = doc.talkingPoints;
  doc.talkingPoints = [credential];
  doc.narratives = [nursing, rescue, board].map(({ label, statement, visibility, supportingItemIds }, i) => ({
    id: ["care", "rescue", "governance"][i], title: label, supportingItemIds,
    variants: [{ text: statement, visibility }],
  }));
  return doc;
}

function consulting() {
  const doc = trialCopy(example("consulting-company"));
  // Extend the modeling example by one fictional board appointment.
  doc.governance = [{ id: "chapter", organization: "Local Operations Association",
    role: "board-director", dateRange: { start: { year: 2019 }, end: { year: 2024 } } }];
  doc.narratives = [{
    id: "year-2021", title: "The four hats I wore in 2021",
    supportingItemIds: ["practice", "interim-appointment", "chapter"],
    variants: [
      { text: "I ran my firm, advised one client, ran operations for another and served on our local association board.",
        visibility: "public" },
      { text: "Both clients paid my firm. At Client A I recommended what to buy. At Client B I signed the purchase orders. I took both perspectives to the chapter board.",
        about: "How I explain the difference when someone asks if I’ve run a department.",
        visibility: "shared", audiences: ["interviewers"], reviewStatus: "user-confirmed" },
      { text: "I kept reaching for my pen at Client A. It was their call, even when I thought they were wrong.",
        about: "The part I left out when I told the board.", provenance: { source: "authored" } },
    ],
  }];
  return doc;
}

function growth() {
  const doc = trialCopy(records.scope());
  const role = doc.experience[0].positions[0];
  const [reflection] = role.reflections;
  doc.narratives = [{
    id: "director", title: "What changed while my title stayed the same",
    supportingItemIds: ["service", "early", "middle", "latest", reflection.id],
    variants: [
      { text: "I went from doing the work myself to coaching team leads.", visibility: "shared" },
      { text: reflection.text, about: "Looking back in 2025", visibility: reflection.visibility },
    ],
  }];
  return doc;
}

function teaching() {
  const doc = trialCopy(records.lessons());
  const [first, second, third] = doc.talkingPoints;
  const telling = point => ({ text: point.statement, about: point.uses[0], visibility: point.visibility });
  doc.narratives = [
    { id: "targets", title: "What counts as a good day?", supportingItemIds: first.supportingItemIds,
      variants: [telling(first), telling(third)] },
    { id: "observe", title: "Walk through a shift together", supportingItemIds: second.supportingItemIds,
      variants: [telling(second)] },
  ];
  delete doc.talkingPoints;
  return doc;
}

const cases = { tracks, consulting, growth, teaching };

// Select by position only within the current filtered view. It carries no preference.
function read(doc, mode, id, position) {
  const { narratives = [] } = mode === "owner" ? doc : filteredCopy(doc, mode);
  if (id === undefined) return narratives.map(({ id, title }) => ({ id, title }));
  const story = narratives.find(item => item.id === id);
  if (!story) return null;
  if (position === undefined) return story.variants.map(({ about }, index) =>
    about === undefined ? { index } : { index, about });
  if (!/^(0|[1-9][0-9]*)$/.test(position)) return null;
  const telling = story.variants[position];
  return telling ? { ...telling, supportingItemIds: story.supportingItemIds ?? [] } : null;
}

if (require.main === module) {
  const [name, mode = "owner", id, position] = process.argv.slice(2);
  if (!Object.hasOwn(cases, name)) throw new Error("Choose " + Object.keys(cases).join(", "));
  console.log(JSON.stringify(read(cases[name](), mode, id, position), null, 2));
}
module.exports = { cases, read };
