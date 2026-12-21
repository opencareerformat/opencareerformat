"use strict";

const { resolvedVisibility } = require("../lib/visibility");

// Follow only schema-defined item paths. Never treat arbitrary nested IDs as career items.
function related(doc, id) {
  const draft = doc.schemaVersion === "0.4" && doc.$schema === "urn:ocf:experimental:0.4";
  if (!draft && doc.schemaVersion !== "0.3") throw new Error("unsupported OCF version for -related");
  const index = draft ? require("../experiments/relationship-index") : require("../schema-index.json");
  const paths = new Set(index.idDefinitionPaths.map(({ segments }) => segments.join(".")));
  // Media appearances can refer to career items without defining IDs of their own.
  paths.add("mediaAppearances.*");
  const items = [];
  const byId = new Map();

  function visit(value, path, parent) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((child, i) => visit(child, [...path, i], parent));
      return;
    }
    const pattern = path.map(k => typeof k === "number" ? "*" : k);
    if (paths.has(pattern.join("."))) {
      const item = { value, path, parent, links: [], visibility: resolvedVisibility(value, pattern) };
      if (typeof value.id === "string" && value.id) {
        if (byId.has(value.id)) throw new Error("ambiguous item ID");
        byId.set(value.id, item);
      }
      for (const [field, rule] of Object.entries(index.referenceFields)) {
        if (rule.target === "organization-key") continue;
        const targets = rule.many ? value[field] : [value[field]];
        if (!Array.isArray(targets)) continue;
        for (const target of targets) {
          if (typeof target === "string") item.links.push({ field, target });
        }
      }
      items.push(item);
      parent = item;
    }
    for (const [key, child] of Object.entries(value)) visit(child, [...path, key], parent);
  }
  visit(doc, [], null);
  const focus = byId.get(id);
  if (!focus) throw new Error("unknown item ID for -related");
  const lines = [];
  let shared = false;
  function add(prefix, item) {
    const { value: v, path, visibility } = item;
    const type = path.at(-2);
    const when = [v.date?.year, v.date?.month, v.date?.day].filter(Boolean)
      .map(part => String(part).padStart(2, "0")).join("-");
    const organization = v.organization || doc.organizations?.[v.organizationRef]?.name;
    const heading = [organization, v.roleTitle || v.role].filter(Boolean).join(" — ");
    const reflection = type === "reflections" && (!v.kind || v.kind === "reflection") && (v.text || v.value);
    const label = v.label || v.title || v.name || v.institution || heading ||
      v.question || (v.claim && "Avoid: " + v.claim) || v.statement || v.headline ||
      v.summary || v.fileName || reflection || v.kind || "";
    const preview = String(label).replace(/\s+/g, " ").trim();
    const tellingCount = type === "narratives" && v.variants?.length;
    const tags = [when, visibility, v.reviewStatus,
      tellingCount && tellingCount + (tellingCount === 1 ? " telling" : " tellings")].filter(Boolean);
    if (visibility === "shared") shared = true;
    lines.push([prefix, v.id ? "[" + v.id + "]" : "/" + path.join("/"), type,
      preview.length > 90 ? preview.slice(0, 89) + "…" : preview,
      tags.length && "[" + tags.join(", ") + "]"].filter(Boolean).join(" "));
  }
  add("Item", focus);
  for (const { field, target } of focus.links) {
    const other = byId.get(target);
    if (other) add("To " + field, other);
    else lines.push("To " + field + " [" + target + "] (not in this copy)");
  }
  for (const item of items) {
    for (const link of item.links) {
      if (link.target === id && item !== focus) add("From " + link.field, item);
    }
  }
  if (focus.parent) add("Within", focus.parent);
  for (const item of items) if (item.parent === focus) add("Contains", item);
  if (lines.length === 1) lines.push("(no direct connections in this copy)");
  if (shared) lines.push("Shared items require a specific audience. Confirm permission before public use.");
  return lines.map(line => line.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, " ")).join("\n");
}

module.exports = { related };
