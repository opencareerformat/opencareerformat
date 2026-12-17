"use strict";

// An allowlist of browsable records, never an arbitrary JSON-path evaluator.
// Pointers work for older records without IDs, within this exact revision only.
const controls = ["id", "visibility", "reviewStatus", "reviewNote", "supersededById", "audiences"];
function pick(item, fields = []) {
  return Object.fromEntries([...controls, ...fields].filter(k => Object.hasOwn(item, k)).map(k => [k, item[k]]));
}

function focus(master, level, selectors, lookup) {
  if (master.schemaVersion !== "0.3") throw new Error("focus requires OCF 0.3");
  const records = new Map();
  function add(parent, key, index, item) {
    const pointer = parent.pointer + "/" + key + (index === null ? "" : "/" + index);
    const record = { pointer, key, item, parent, children: [] };
    parent.children.push(record);
    records.set(pointer, record);
    return record;
  }
  function collect(parent, keys) {
    for (const key of keys) {
      (parent.item[key] || []).forEach((item, i) => {
        const child = add(parent, key, i, item);
        if (key === "experience") collect(child, ["positions", "spanning", "reflections"]);
        if (key === "positions") collect(child, ["achievements", "reflections", "titleVariants"]);
        if (key === "achievements" || key === "spanning") collect(child, ["narrativeVariants"]);
      });
    }
  }
  const root = { pointer: "", item: master, children: [] };
  collect(root, ["experience", "sourceArtifacts", "positioningVariants", "talkingPoints"]);
  if (master.voice) add(root, "voice", null, master.voice);

  function describe(record, extra = []) {
    const { pointer, key, item } = record;
    const labels = {
      experience: ["name", "organizationRef", "dateRange"], positions: ["title", "dateRange"],
      reflections: ["kind", "date"], sourceArtifacts: ["kind", "label", "capturedDate"],
      narrativeVariants: ["label"], positioningVariants: ["label"], titleVariants: ["kind"],
      talkingPoints: ["label"], achievements: ["kind"], spanning: ["kind"],
    };
    return { pointer, ...pick(item, [...(labels[key] || []), ...extra]) };
  }
  const allowed = [
    ["experience", "positions"],
    ["experience", "positions"],
    ["experience", "positions"],
    ["achievements", "spanning", "reflections", "sourceArtifacts"],
    ["narrativeVariants", "titleVariants", "positioningVariants", "talkingPoints", "voice"],
  ];
  function project(record) {
    const { key, item, children, parent } = record;
    if (!allowed[level].includes(key)) throw new Error("unsupported selection for level " + level + ": " + record.pointer);
    const ancestors = [];
    for (let node = parent; node !== root; node = node.parent) ancestors.unshift(describe(node));
    const result = { ancestors, ...describe(record) };
    if (level === 1) {
      Object.assign(result, pick(item, ["summary", "description", "teamSize", "directReports", "techStack"]));
      result.available = children.reduce((counts, child) => {
        counts[child.key] = (counts[child.key] || 0) + 1;
        return counts;
      }, {});
    } else if (level === 2) {
      result.entries = children.map(child => ({
        ...describe(child, ["statement", "attribution", "metrics", "skills"]),
        ...(child.children.length ? { variants: child.children.map(v => describe(v)) } : {}),
      }));
    } else if (level === 3) {
      Object.assign(result, pick(item, ["statement", "shortStatement", "text", "value", "longform",
        "metrics", "skills", "dateRange", "attribution", "provenance", "supportingFacts", "notes"]));
      if (children.length) result.variants = children.map(v => describe(v));
    } else if (level === 4) {
      result.expression = item;
      if (parent !== root) result.basis = pick(parent.item, ["statement", "attribution", "title"]);
    }
    return result;
  }
  function resolve(selector) {
    const pointer = selector.startsWith("/") ? selector : lookup(selector);
    const record = records.get(pointer);
    if (!record) throw new Error("unknown or unsupported record: " + selector);
    return record;
  }
  const selected = level === 0
    ? [...records.values()].filter(record => allowed[0].includes(record.key))
    : selectors.map(resolve);
  const view = {
    cautions: (master.cautions || []).map(item => pick(item, ["claim", "reason"])),
    openQuestions: (master.openQuestions || []).map(item => pick(item, ["question", "context"])),
    records: selected.map(project),
  };
  if (level === 0) {
    view.skills = (master.skills || []).map(item => pick(item, ["name"]));
    view.expression = root.children.filter(r => allowed[4].includes(r.key)).map(r => describe(r));
  }
  return view;
}

module.exports = { focus };
