#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const readline = require("node:readline");
const usage = "Usage: inspect <file.ocf.json> [-level 0..4] [-filter ID|@section|c.a] | inspect <file.ocf.json> -filter ID -related | inspect <file.ocf.json> --interactive";

// Letters are local to the current list. They never enter the OCF.
function letter(i) {
  let label = "";
  for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(97 + (n - 1) % 26) + label;
  }
  return label;
}

function date(d) {
  if (d?.present) return "present";
  return [d?.year, d?.month, d?.day].filter(Boolean).map(n => String(n).padStart(2, "0")).join("-");
}

function row(label, item, children = [], fallback = "") {
  const tags = [item.visibility || fallback, item.reviewStatus, item.supersededById && "superseded"].filter(Boolean);
  const text = [item.id && "[" + item.id + "]", label, tags.length && "[" + tags.join(", ") + "]"].filter(Boolean).join(" ");
  // Source text must stay on its own line and cannot emit terminal controls.
  return { id: item.id, visibility: item.visibility || fallback, text: text.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, " "), children };
}

function metrics(item) {
  return (item.metrics || []).map(m => row([m.kind, m.value ?? [m.from, m.to].join(" → "),
    m.unit, m.period, m.basisLabel || m.basis, m.note].filter(v => v != null).join(" "), m));
}

function attributionRows(item) {
  const p = item.provenance || {};
  const origin = [p.source, typeof p.date === "object" ? date(p.date) : p.date,
    item.sourceArtifactId || p.sourceArtifactId, p.note].filter(v => typeof v === "string" && v);
  return [
    ...(origin.length ? [row("Provenance — " + origin.join(" · "), {})] : []),
    ...(item.reviewNote ? [row("Review — " + item.reviewNote, {})] : []),
  ];
}

function bullet(item) {
  const details = [...metrics(item), ...attributionRows(item)];
  if (item.attribution?.scope) details.push(row("Scope — " + item.attribution.scope, {}));
  for (const fact of item.supportingFacts || []) {
    const extra = metrics(fact);
    if (fact.sourceArtifactId) extra.push(row("Source — " + fact.sourceArtifactId, {}));
    if (fact.note) extra.push(row(fact.note, {}));
    details.push(row(dated(fact.statement, fact), fact, extra, "private"));
  }
  if (item.longform) details.push(row("Full account", {}, [row(item.longform, {})]));
  for (const variant of item.narrativeVariants || []) {
    const fields = ["headline", "title", "summary", "description", "statement", "shortStatement", "longform"];
    const wording = fields.filter(k => variant[k]).map(k => row(variant[k], {}));
    details.push(row(variant.label || "Wording variant", variant, [...wording, ...attributionRows(variant)], "shared"));
  }
  return row(item.statement || item.shortStatement || "Achievement", item, details, "shared");
}

function reflectionDetails(r) {
  const content = [r.text, r.value].filter(v => v != null).map(v => row(String(v), {}));
  return [...content, ...attributionRows(r)];
}

function reflections(item) {
  return (item.reflections || []).map(r => ({
    ...row([r.kind, date(r.date)].filter(Boolean).join(" — "), r,
      reflectionDetails(r), "private"),
    selectOnly: true,
  }));
}

function dated(label, item) {
  const range = [date(item.dateRange?.start), date(item.dateRange?.end)].filter(Boolean).join("–");
  const when = [date(item.date), range].filter(Boolean).join(", ");
  return when ? label + " (" + when + ")" : label;
}

function competency(c) {
  return row([c.label, c.description, c.skills?.join(", ")].filter(Boolean).join(" — "), c);
}

function roleDetails(p) {
  const scope = [];
  if (p.teamSize != null) scope.push("Team size: " + p.teamSize);
  if (p.directReports != null) scope.push("Direct reports: " + p.directReports);
  return [
    ...(p.summary ? [row(p.summary, {})] : []),
    ...(scope.length ? [row(scope.join(", "), {})] : []),
    ...(p.techStack?.length ? [row("Tools: " + p.techStack.join(", "), {})] : []),
    ...(p.competencies || []).map(competency),
  ];
}

// Section handles are local shortcuts, never identifiers written to a file.
// Show their names in broad views and load their contents only on selection.
function sections(doc) {
  const result = [];
  function add(handle, title, children, item = {}, fallback = "") {
    if (!children.length) return;
    result.push({ ...row(title, { ...item, id: "@" + handle }, children, fallback), selectOnly: true });
  }
  const person = doc.person || {};
  const goals = doc.goals || {};
  add("overview", "Career overview", [person.headline, person.summary].filter(Boolean).map(v => row(v, {})));
  add("skills", "Skills and competencies", [
    ...(doc.skills || []).map(s => row(dated([s.name, s.proficiency, s.current === false && "past"]
      .filter(Boolean).join(" — "), s), s)),
    ...(doc.competencies || []).map(competency),
  ]);
  add("goals", "Goals, locations and constraints", [
    ...(goals.summary ? [row(goals.summary, {})] : []),
    ...(goals.roles || []).map(r => row([r.title, r.preference, r.notes].filter(Boolean).join(" — "), {})),
    ...(goals.locations || []).map(l => row([l.value, l.preference].filter(Boolean).join(" — "), {})),
    ...(goals.constraints || []).map(c => row("Constraint: " + c, {})),
    ...(goals.motivations || []).map(m => row("Motivation: " + m, {})),
  ], goals, "private");
  add("eligibility", "Work authorization and clearances", [
    ...(person.workAuthorization || []).map(w => row([w.country, w.status, w.renderAs].filter(Boolean).join(" — "), w, [], "private")),
    ...(person.clearances || []).map(c => row(dated([c.name || c.level, c.issuedBy, c.status,
      c.polygraph && "polygraph: " + c.polygraph].filter(Boolean).join(" — "), c), c, [], "private")),
  ]);
  function list(handle, title, items, heading, detail) {
    add(handle, title, (items || []).map((item, i) => {
      const extra = [detail(item), item.reviewNote, item.supersededById && "Superseded by " + item.supersededById]
        .flat().filter(Boolean).map(value => row(value, {}));
      const { reviewStatus, supersededById } = item;
      return {
        ...row(heading(item), item, extra, "private"),
        preview: row(heading(item), { reviewStatus, supersededById }).text,
        selector: "@" + handle + "." + letter(i),
      };
    }));
  }
  list("cautions", "Cautions", doc.cautions, c => "Avoid: " + c.claim, c => c.reason);
  list("questions", "Open questions", doc.openQuestions, q => q.question, q => q.context);
  list("talkingPoints", "Talking points", doc.talkingPoints,
    t => [t.label || t.statement, t.uses?.join(", ")].filter(Boolean).join(" — "),
    t => [t.label && t.statement, t.evidenceSummary,
      t.supportingItemIds?.length && "Supporting IDs: " + t.supportingItemIds.join(", "),
      ...(t.supportingEvidence || []).map(e => [e.id, e.path, e.kind, e.summary].filter(Boolean).join(" — "))]);
  list("sources", "Source artifacts and notes", doc.sourceArtifacts,
    s => [s.kind, s.label || s.fileName || s.id, date(s.artifactDate) || "captured " + date(s.capturedDate)]
      .filter(Boolean).join(" — "),
    s => [s.artifactDate && "Captured: " + date(s.capturedDate), s.audience, s.sourceTool, s.notes]);
  return result;
}

function outline(doc) {
  if (doc?.schemaVersion !== "0.3") throw new Error("inspect requires an OCF 0.3 file");
  const name = item => item.institution || item.name ||
    doc.organizations?.[item.organizationRef]?.name || item.organizationRef;
  const schools = (doc.education || []).map(e => {
    const program = [e.degree, e.field].filter(Boolean).join(" — ") || e.kind || "Study";
    return row(name(e) || "School", e, [row(dated(program, e), {}, (e.achievements || []).map(bullet))]);
  });
  const employers = (doc.experience || []).map(e => {
    const roles = (e.positions || []).map(p => row(dated(p.title, p), p,
      [...(p.achievements || []).map(bullet), ...reflections(p), ...roleDetails(p)]));
    const shared = [...(e.spanning || []).map(bullet), ...reflections(e)];
    if (shared.length) roles.push(row("Across this tenure", {}, shared));
    return row(name(e) || e.kind || "Experience", e, roles);
  });
  const certificates = (doc.certifications || []).map(c => row(c.name, c,
    [c.issuer?.name || c.issuer, c.status].filter(Boolean).map(v => row(v, {}))));
  const service = (doc.service || []).map(s => row(s.organization, s,
    [row(dated(s.role || "Service", s), {}, (s.achievements || []).map(bullet))]));
  const governance = (doc.governance || []).map(g => {
    const title = g.roleTitle && g.roleTitle !== g.role ? g.roleTitle + " — " + g.role : g.role;
    const details = (g.achievements || []).map(bullet);
    if (g.committees?.length) details.push(row("Committees: " + g.committees.join(", "), {}));
    if (g.context) details.push(row("Context: " + g.context, {}));
    if (g.compensated != null) details.push(row("Compensated: " + (g.compensated ? "yes" : "no"), {}));
    if (g.equity != null) details.push(row("Equity: " + (g.equity ? "yes" : "no"), {}));
    return row(g.organization + " — Governance", g, [row(dated(title, g), {}, details)], "shared");
  });
  const talks = (doc.speaking || []).map(t => row(t.event || "Speaking", t, [row(t.title, {})]));
  return [...schools, ...employers, ...certificates, ...service, ...governance, ...talks, ...sections(doc)];
}

function inspect(tree, args, previous = []) {
  const options = new Map();
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, "-");
    if (!["-level", "-filter"].includes(key) || options.has(key) || !args[i + 1]) throw new Error(usage);
    options.set(key, args[i + 1]);
  }
  const depth = options.get("-level") ?? "0";
  if (!/^[0-4]$/.test(depth)) throw new Error(usage);
  const level = Number(depth);
  const filter = options.get("-filter");
  const matches = [];
  function locate(rows, parent) {
    rows.forEach((entry, i) => {
      const current = [...parent, letter(i)];
      if (entry.id === filter || entry.selector === filter) matches.push(current);
      locate(entry.children, current);
    });
  }
  if (filter) locate(tree, []);
  if (matches.length > 1) throw new Error("ambiguous item ID");
  let path = matches[0] || (filter ? filter.split(".") : []);
  // Resolve shorthand only when the preceding result displayed one parent.
  if (!matches.length && filter && path.length === 1 && level > 1 && previous.length === level - 1) {
    path = [...previous, filter];
  }
  if (path.some(part => !/^[a-z]+$/.test(part))) throw new Error("unknown item ID or invalid filter");
  if (path.length > level + 1) throw new Error("choose a deeper level for this selection");
  const lines = [];
  let showSharingNote = false;
  function print(rows, depth) {
    const chosen = path[depth];
    const indent = "  ".repeat(depth);
    if (chosen && !rows.some((_, i) => letter(i) === chosen)) {
      throw new Error("no match for filter " + path.join("."));
    }
    if (!rows.length) lines.push(indent + "(no entries at this level)");
    rows.forEach(({ text, children, selectOnly, preview, selector, visibility }, i) => {
      const key = letter(i);
      if (chosen && chosen !== key) return;
      if (preview !== undefined && depth === level) {
        lines.push(indent + selector + " - " + preview);
        return;
      }
      if (visibility === "shared") showSharingNote = true;
      lines.push(indent + (chosen ? "" : key + " - ") + text);
      if (selectOnly && children.length) {
        const hint = children[0].selector
          ? "level 1 list, level 2 details by selector or ID"
          : (chosen ? "complete at level " : "select with -filter at level ") + (depth + 1);
        lines[lines.length - 1] += " (" + hint + ")";
      }
      if (selectOnly && !chosen) return;
      if (depth < level && (children.length || depth < path.length)) {
        print(children, depth + 1);
      }
    });
  }
  print(tree, 0);
  if (showSharingNote) {
    lines.push("Shared items require a specific audience. Confirm permission before public use.");
  }
  return { text: lines.join("\n"), path: path.length === level ? path : [] };
}

async function main([file, ...args]) {
  if (file === "--help") return console.log(usage);
  if (!file) throw new Error(usage);
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  let tree;
  function query(words, previous) {
    const flag = words.findIndex(word => /^--?related$/.test(word));
    if (flag !== -1) {
      const rest = words.filter((_, i) => i !== flag);
      if (rest.length !== 2 || !/^--?filter$/.test(rest[0]) || !rest[1]) throw new Error(usage);
      return { text: require("./related").related(doc, rest[1]), path: [] };
    }
    tree ??= outline(doc);
    return inspect(tree, words, previous);
  }
  if (args.length !== 1 || args[0] !== "--interactive") return console.log(query(args).text);
  const input = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "inspect> " });
  let previous = [];
  if (input.terminal) input.prompt();
  for await (const line of input) {
    const words = line.trim().split(/\s+/);
    if (["exit", "quit"].includes(words[0])) break;
    if (!words[0]) {
      if (input.terminal) input.prompt();
      continue;
    }
    if (words[0] === "inspect") words.shift();
    try {
      const result = query(words, previous);
      console.log(result.text);
      previous = result.path;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
    if (input.terminal) input.prompt();
  }
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error instanceof SyntaxError ? "Invalid JSON" : error.message);
  process.exitCode = 1;
});

module.exports = { inspect, outline };
