const schemaIndex = require("../schema-index.json");

const OMIT = Symbol("omit");
const VALID_VISIBILITY = new Set(["public", "shared", "private"]);
const EXTENSION_NAMESPACE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const visibilityPaths = schemaIndex.visibilityPaths;
const defaultByPath = new Map(visibilityPaths.map((item) => [item.segments.join("."), item.default]));
const structuralPathKeys = new Set(schemaIndex.structuralPaths);
const structuralPaths = schemaIndex.structuralPaths.map((item) => item ? item.split(".") : []);
const idPathGroups = new Map(
  schemaIndex.idDefinitionPaths.map((item) => [item.segments.join("."), item.group]),
);

// Visibility-only copies can retain review history. Material selected for reuse cannot.
function isReusable(item) {
  return item?.reviewStatus !== "do-not-use" && item?.reviewStatus !== "superseded";
}

function filterForUse(value, mode = "shared", options = {}) {
  return filterByVisibility(value, mode, { ...options, forUse: true });
}

function filterByVisibility(value, mode = "shared", options = {}) {
  const filtered = filterValue(value, [], {
    mode, forUse: options.forUse,
    withholdDates: value?.schemaVersion === "0.4" && value.$schema === "urn:ocf:experimental:0.4",
  });
  if (filtered === OMIT) return undefined;
  if (!options.preserveFilteredReferences) {
    pruneFilteredReferences(filtered, collectTargets(value), collectTargets(filtered));
  }
  if (!options.preserveMetadata && filtered && typeof filtered === "object") {
    delete filtered.meta;
  }
  return filtered;
}

function resolvedVisibility(value, segments = []) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  if (Object.prototype.hasOwnProperty.call(value, "visibility")) {
    return VALID_VISIBILITY.has(value.visibility) ? value.visibility : "private";
  }
  const exact = defaultByPath.get(segments.join("."));
  if (exact) return exact;
  return visibilityPaths.find((item) => matchesSchemaPath(item.segments, segments))?.default;
}

function unknownExtensionWarning(document) {
  const namespaces = new Set();
  collectExtensionNamespaces(document, namespaces);

  if (namespaces.size === 0) return undefined;
  const noun = namespaces.size === 1 ? "namespace was" : "namespaces were";
  return `Warning: ${namespaces.size} unknown extension ${noun} encountered. Generic visibility filtering excludes extension namespaces without explicit valid visibility and cannot determine whether retained extension content is safe to share; review it before use.`;
}

function collectExtensionNamespaces(value, namespaces) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectExtensionNamespaces(item, namespaces));
    return;
  }
  if (!value || typeof value !== "object") return;

  if (value.extensions && typeof value.extensions === "object" && !Array.isArray(value.extensions)) {
    for (const namespace of Object.keys(value.extensions)) {
      if (EXTENSION_NAMESPACE.test(namespace)) namespaces.add(namespace);
    }
  }
  for (const [key, item] of Object.entries(value)) {
    if (key !== "extensions") collectExtensionNamespaces(item, namespaces);
  }
}

function filterValue(value, segments, policy, opaqueNamespaceAllowed = false) {
  if (Array.isArray(value)) {
    return value
      .map((item) => filterValue(item, [...segments, "*"], policy, opaqueNamespaceAllowed))
      .filter((item) => item !== OMIT);
  }

  if (!value || typeof value !== "object") return value;

  if (policy.forUse && segments.at(-1) === "*" && !opaqueNamespaceAllowed && !isReusable(value)) return OMIT;
  const visibility = resolvedVisibility(value, segments);
  const hidden = visibility === "private" || (policy.mode === "public" && visibility && visibility !== "public");
  // Only a retained parent can reach this point. Never mark an absent range
  // or interpret a vendor payload as an OCF date. Keep earlier omissions stable.
  if (policy.withholdDates && segments.at(-1) === "dateRange" && defaultByPath.has(segments.join(".")) &&
      (hidden || value.withheld === true)) return { withheld: true };
  if (hidden) return OMIT;
  const allowsOpaquePayload = opaqueNamespaceAllowed || isExplicitlyVisibleExtensionNamespace(value, segments);
  if (visibility === undefined && !allowsOpaquePayload && !isStructuralPath(segments)) return OMIT;

  const result = {};
  for (const [key, item] of Object.entries(value)) {
    // Every referencing entry has its own display label. Even a registry key
    // or historical domain can identify an organization behind that label.
    if (!segments.length && key === "organizations") continue;
    if (segments.length === 2 && segments[1] === "*" &&
        (key === "organizationRef" || key === "domainAtTime")) continue;
    const filtered = filterValue(item, [...segments, key], policy, allowsOpaquePayload);
    if (filtered !== OMIT) result[key] = filtered;
  }
  return result;
}

function collectTargets(document) {
  const targets = new Map([
    ["any-id", new Set()],
    ["source-artifact", new Set()],
    ["experience", new Set()],
    ["project", new Set()],
    ["achievement", new Set()],
  ]);

  walk(document, [], (value, segments) => {
    const group = idPathGroups.get(patternPath(segments));
    if (!group || typeof value.id !== "string") return;
    targets.get("any-id").add(value.id);
    targets.get(group)?.add(value.id);
  });
  return targets;
}

function pruneFilteredReferences(document, originalTargets, filteredTargets) {
  walk(document, [], (value) => {
    for (const [field, rule] of Object.entries(schemaIndex.referenceFields)) {
      if (rule.target === "organization-key" || !Object.prototype.hasOwnProperty.call(value, field)) continue;
      const existedAndWasFiltered = (targetId) =>
        originalTargets.get(rule.target)?.has(targetId) && !filteredTargets.get(rule.target)?.has(targetId);

      if (rule.many && Array.isArray(value[field])) {
        value[field] = value[field].filter((targetId) => !existedAndWasFiltered(targetId));
        if (value[field].length === 0) delete value[field];
      } else if (!rule.many && typeof value[field] === "string" && existedAndWasFiltered(value[field])) {
        delete value[field];
      }
    }
  });
}

function walk(value, segments, visit) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, [...segments, index], visit));
    return;
  }
  if (!value || typeof value !== "object") return;
  visit(value, segments);
  for (const [key, item] of Object.entries(value)) walk(item, [...segments, key], visit);
}

function patternPath(segments) {
  return segments.map((part) => typeof part === "number" ? "*" : part).join(".");
}

function isStructuralPath(segments) {
  if (structuralPathKeys.has(segments.join("."))) return true;
  return structuralPaths.some((item) => matchesSchemaPath(item, segments));
}

function matchesSchemaPath(pattern, segments) {
  return pattern.length === segments.length && pattern.every((part, index) => part === "*" || part === segments[index]);
}

function isExplicitlyVisibleExtensionNamespace(value, segments) {
  return segments.length >= 2 && segments.at(-2) === "extensions" && VALID_VISIBILITY.has(value.visibility);
}

module.exports = { filterByVisibility, filterForUse, isReusable, resolvedVisibility, unknownExtensionWarning };
