#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const readline = require("node:readline");
const usage = "Usage: inspect <file.ocf.json> [-level 0..4] [-filter ID|c.a] | inspect <file.ocf.json> --interactive";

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
  return { id: item.id, text: text.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, " "), children };
}

function metrics(item) {
  return (item.metrics || []).map(m => row([m.kind, m.value ?? [m.from, m.to].join(" → "),
    m.unit, m.period, m.basisLabel || m.basis, m.note].filter(v => v != null).join(" "), m));
}

function bullet(item) {
  const details = metrics(item);
  if (item.attribution?.scope) details.push(row("Scope — " + item.attribution.scope, {}));
  for (const fact of item.supportingFacts || []) {
    const extra = metrics(fact);
    if (fact.sourceArtifactId) extra.push(row("Source — " + fact.sourceArtifactId, {}));
    if (fact.note) extra.push(row(fact.note, {}));
    details.push(row(fact.statement, fact, extra, "private"));
  }
  if (item.longform) details.push(row("Full account", {}, [row(item.longform, {})]));
  for (const variant of item.narrativeVariants || []) {
    const fields = ["headline", "title", "summary", "description", "statement", "shortStatement", "longform"];
    const wording = fields.filter(k => variant[k]).map(k => row(variant[k], {}));
    details.push(row(variant.label || "Wording variant", variant, wording));
  }
  return row(item.statement || item.shortStatement || "Achievement", item, details);
}

function reflections(item) {
  return (item.reflections || []).map(r => row([r.kind, date(r.date)].filter(Boolean).join(" — "),
    r, [r.text, r.value].filter(v => v != null).map(v => row(String(v), {})), "private"));
}

function outline(doc) {
  if (doc?.schemaVersion !== "0.3") throw new Error("inspect requires an OCF 0.3 file");
  const name = item => item.institution || item.name ||
    doc.organizations?.[item.organizationRef]?.name || item.organizationRef;
  const dated = (label, item) => {
    const range = [date(item.dateRange?.start), date(item.dateRange?.end)].filter(Boolean).join("–");
    return range ? label + " (" + range + ")" : label;
  };
  const schools = (doc.education || []).map(e => {
    const program = [e.degree, e.field].filter(Boolean).join(" — ") || e.kind || "Study";
    return row(name(e) || "School", e, [row(dated(program, e), {}, (e.achievements || []).map(bullet))]);
  });
  const employers = (doc.experience || []).map(e => {
    const roles = (e.positions || []).map(p => row(dated(p.title, p), p,
      [...(p.achievements || []).map(bullet), ...reflections(p)]));
    const shared = [...(e.spanning || []).map(bullet), ...reflections(e)];
    if (shared.length) roles.push(row("Across this tenure", {}, shared));
    return row(name(e) || e.kind || "Experience", e, roles);
  });
  const certificates = (doc.certifications || []).map(c => row(c.name, c,
    [c.issuer?.name || c.issuer, c.status].filter(Boolean).map(v => row(v, {}))));
  const service = (doc.service || []).map(s => row(s.organization, s,
    [row(dated(s.role || "Service", s), {}, (s.achievements || []).map(bullet))]));
  const talks = (doc.speaking || []).map(t => row(t.event || "Speaking", t, [row(t.title, {})]));
  return [...schools, ...employers, ...certificates, ...service, ...talks];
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
      if (entry.id === filter) matches.push(current);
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
  function print(rows, depth) {
    const chosen = path[depth];
    const indent = "  ".repeat(depth);
    if (chosen && !rows.some((_, i) => letter(i) === chosen)) {
      throw new Error("no match for filter " + path.join("."));
    }
    if (!rows.length) lines.push(indent + "(no entries at this level)");
    rows.forEach(({ text, children }, i) => {
      const key = letter(i);
      if (chosen && chosen !== key) return;
      lines.push(indent + (chosen ? "" : key + " - ") + text);
      if (depth < level && (children.length || depth < path.length)) print(children, depth + 1);
    });
  }
  print(tree, 0);
  return { text: lines.join("\n"), path: path.length === level ? path : [] };
}

async function main([file, ...args]) {
  if (file === "--help") return console.log(usage);
  if (!file) throw new Error(usage);
  const tree = outline(JSON.parse(fs.readFileSync(file, "utf8")));
  if (args.length !== 1 || args[0] !== "--interactive") return console.log(inspect(tree, args).text);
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
      const result = inspect(tree, words, previous);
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
