"use strict";

const assert = require("node:assert/strict");
const { filterByVisibility, filterForUse } = require("../lib/visibility");
const { curateForJob } = require("../curators/job-description");
const { reviewForExport, validateReviewed } = require("../curators/review-for-export");
const { toJsonResume } = require("../exporters/json-resume");
const { toLinkedInBundle } = require("../exporters/linkedin");
const { toRenderCv } = require("../exporters/rendercv");

module.exports = async function testReviewDecisions() {
  const source = require("../experiments/records").scope();
  source.meta = { id: "trial", fileRole: "export-ready" };
  const entry = source.experience[0];
  const role = entry.positions[0];
  const original = role.achievements[0];
  entry.visibility = role.visibility = original.visibility = "public";
  original.reviewStatus = "user-confirmed";
  original.reviewNote = "Original only";
  original.provenance = { source: "authored" };
  original.shortStatement = "Original short form";
  original.narrativeVariants = [];
  role.titleVariants = [];
  for (const reviewStatus of ["do-not-use", "superseded"]) {
    const blocked = { visibility: "public", reviewStatus };
    role.achievements.push({ ...blocked, statement: "Excluded service operations" });
    original.narrativeVariants.push({ ...blocked, statement: "Excluded variant" });
    original.supportingFacts.push({ ...blocked, statement: "Excluded fact" });
    role.titleVariants.push({ ...blocked, title: "Excluded title", kind: "other", basis: "Alias" });
  }
  const position = doc => doc.experience[0].positions[0];
  const achievement = doc => position(doc).achievements[0];
  assert.deepEqual(validateReviewed(source), []);
  assert.equal(position(filterByVisibility(source)).achievements.length, 3);
  const curated = curateForJob(source, "service operations");
  assert.doesNotMatch(JSON.stringify(curated), /Excluded/);
  assert.equal(achievement(curated).id, "service");
  assert.deepEqual(toJsonResume(source).work[0].highlights, [original.statement]);
  const linked = toLinkedInBundle(source);
  assert.match(linked, /Led service operations/);
  assert.doesNotMatch(linked, /Excluded/);
  const render = toRenderCv(source);
  assert.deepEqual(render.report.errors, []);
  assert.deepEqual(render.document.cv.sections.Experience[0].highlights, [original.statement]);

  source.meta.fileRole = "candidate-curated";
  source.sourceArtifacts = [{ id: "draft", kind: "resume", capturedDate: { year: 2026 }, visibility: "private" }];
  const alternative = { label: "Brief", statement: "Ran service operations.", visibility: "shared" };
  original.narrativeVariants.push({ ...alternative, id: "first" }, {
    ...alternative, id: "second", sourceArtifactId: "draft", provenance: { source: "llm-suggested" }, reviewStatus: "needs-review",
    reviewNote: "Check wording", reviewedBy: "Owner", reviewedDate: { year: 2026 },
  });
  role.titleVariants.push({ id: "alias", title: "Operations director", kind: "official-alias",
    basis: "Also on staff directory", reviewStatus: "user-confirmed", visibility: "shared" });
  const before = structuredClone(source);
  async function review(choice, replacement = "") {
    const result = await reviewForExport(source, async prompt => {
      assert.doesNotMatch(prompt, /Excluded/);
      if (prompt.startsWith("Choose final achievement")) return choice;
      if (prompt.startsWith("Choose final title")) return "2";
      if (prompt.startsWith("Final achievement wording")) return replacement;
      if (prompt.startsWith("Write this")) return "y";
      return "";
    });
    assert.deepEqual(validateReviewed(result), []);
    assert.doesNotMatch(JSON.stringify(result), /Excluded/);
    return result;
  }
  const child = await review("3");
  assert.equal(child.sourceArtifacts, undefined);
  const selected = achievement(child);
  assert.equal(selected.id, original.id);
  assert.equal(selected.statement, alternative.statement);
  assert.deepEqual(selected.provenance, { source: "llm-suggested", sourceArtifactId: "draft", selectedVariantId: "second" });
  for (const key of ["reviewStatus", "reviewNote", "reviewedBy", "reviewedDate", "visibility"]) {
    assert.deepEqual(selected[key], original.narrativeVariants.at(-1)[key]);
  }
  assert.equal(selected.shortStatement, undefined);
  assert.equal(selected.statement, toJsonResume(child).work[0].highlights[0]);
  assert.equal(filterForUse(child).experience[0].positions[0].provenance.selectedTitle.sourceItemId, "alias");
  assert.equal(position(child).title, "Operations director");
  assert.equal(position(child).provenance.selectedTitle.sourceItemId, "alias");
  assert.equal(position(child).provenance.selectedTitle.reviewStatus, "user-confirmed");
  assert.equal(position(child).visibility, "shared");
  assert.deepEqual(filterForUse(child, "public").experience[0].positions, []);
  const unlabeled = achievement(await review("2"));
  assert.equal(unlabeled.reviewStatus, undefined);
  assert.equal(unlabeled.reviewNote, undefined);
  assert.deepEqual(unlabeled.provenance, { selectedVariantId: "first" });
  const unchanged = achievement(await review("1"));
  assert.equal(unchanged.reviewStatus, "user-confirmed");
  assert.deepEqual(unchanged.provenance, original.provenance);
  const edited = achievement(await review("3", "I ran the service team."));
  assert.equal(edited.reviewStatus, undefined);
  assert.equal(edited.reviewNote, undefined);
  assert.equal(edited.provenance.source, "curated");
  assert.equal(edited.provenance.sourceItemId, "second");
  assert.deepEqual(source, before);
};
