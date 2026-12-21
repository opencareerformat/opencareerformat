#!/usr/bin/env node

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const { spawnSync } = require("child_process");
const path = require("path");
const { filterByVisibility } = require("../lib/visibility");
const { formatDateRange } = require("../exporters/lib/ocf");
const { toJsonResume } = require("../exporters/json-resume");
const { toLinkedInBundle } = require("../exporters/linkedin");
const { toRenderCv, toYaml } = require("../exporters/rendercv");
const { importResumeText } = require("../importers/resume-text-to-ocf");
const { buildPrompt } = require("../ollama/ocf-local-llm");
const { curateForJob, summarizeCuration } = require("../curators/job-description");
const { buildRenderArgs, parseArgs: parseRenderArgs } = require("../renderers/rendercv");
const { validateSemantic } = require("../validator/semantic");
const validateStandalone = require("../validator/standalone.cjs");
const { Ajv2020, addFormats } = require("../validator/dependencies");

testPrivateDefaults();
testInvalidVisibilityFailsClosed();
testOrganizationAndMetadataFiltering();
testOrganizationPresentation();
testCanonicalVariantExport();
testExporterServicePolicy();
testRenderCvExportBoundary();
testRenderCvLocalCommand();
testInteractiveExportReview();
testReferenceToolSmoke();
testCuratorRejectsUnknownFlags();
testDateRangeFormatting();
testImporterSafety();
testOllamaImportMetadata();
testOllamaStdinHandoff();
testSemanticReferences();
testValidatorCli();
testFilterExtensionWarning();
testStandaloneValidator();
testPythonCli();
testContextProfile();
require("./focus");
require("./inspect");
require("./related");
require("./lint");
require("./preservation");
require("./withheld-dates");
require("./consolidation");
require("./achievement-ids");
require("./portable");
require("./review-decisions")().then(() => console.log("reference behavior tests: PASS")).catch(error => {
  console.error(error);
  process.exitCode = 1;
});

function testPrivateDefaults() {
  const source = {
    person: {
      name: { renderAs: "Example Person" },
      contacts: [{ kind: "email", value: "private@example.com" }],
    },
    sourceArtifacts: [{ id: "resume", kind: "resume", capturedDate: { year: 2026 } }],
    talkingPoints: [{ statement: "Private by schema default" }],
    experience: [{
      id: "experience",
      name: "Example",
      positions: [{
        id: "position",
        title: "Role",
        achievements: [{
          id: "achievement",
          statement: "Shared by schema default",
          provenance: { sourceArtifactId: "resume" },
        }],
      }],
    }],
  };
  const filtered = filterByVisibility(source);

  assert.deepStrictEqual(filtered.person.contacts, []);
  assert.deepStrictEqual(filtered.sourceArtifacts, []);
  assert.deepStrictEqual(filtered.talkingPoints, []);
  assert.strictEqual(filtered.experience[0].positions[0].achievements[0].statement, "Shared by schema default");
  assert.strictEqual(filtered.experience[0].positions[0].achievements[0].provenance.sourceArtifactId, undefined);
  assert.deepStrictEqual(validateSemantic(filtered), []);

  const childInput = {
    ...source,
    meta: { parentFileId: "parent-file" },
  };
  const child = filterByVisibility(childInput, "shared", {
    preserveFilteredReferences: true,
    preserveMetadata: true,
  });
  assert.strictEqual(child.experience[0].positions[0].achievements[0].provenance.sourceArtifactId, "resume");
  assert.deepStrictEqual(validateSemantic(child), []);
}

function testOrganizationAndMetadataFiltering() {
  const source = {
    schemaVersion: "0.3",
    meta: {
      id: "private-master",
      fileRole: "candidate-master",
      targetCompany: "Confidential Target",
      lineageNotes: "Removed sensitive history",
    },
    person: { name: { renderAs: "Example Person" } },
    organizations: {
      "visible.example": { name: "Visible Employer" },
      "public.example": { name: "Public Employer", location: { renderAs: "Shared-default location" } },
      "private.example": { name: "Private Recovery Center" },
      "unused.example": { name: "Unreferenced Organization" },
    },
    experience: [
      {
        id: "visible-role",
        name: "Visible Role",
        organizationRef: "visible.example",
        visibility: "shared",
      },
      {
        id: "private-role",
        name: "Private Role",
        organizationRef: "private.example",
        visibility: "private",
      },
      {
        id: "public-role",
        name: "Public Role",
        organizationRef: "public.example",
        visibility: "public",
      },
    ],
  };

  const shared = filterByVisibility(source, "shared");
  assert.strictEqual(shared.meta, undefined);
  assert.strictEqual(shared.organizations, undefined);
  assert.deepStrictEqual(shared.experience.map(e => e.name), ["Visible Role", "Public Role"]);
  assert.ok(shared.experience.every(e => !e.organizationRef));

  const publicOnly = filterByVisibility(source, "public");
  assert.strictEqual(publicOnly.meta, undefined);
  assert.strictEqual(publicOnly.organizations, undefined);
  assert.deepStrictEqual(publicOnly.experience.map(e => e.name), ["Public Role"]);
  assert.strictEqual(publicOnly.experience[0].organizationRef, undefined);
  assert.strictEqual(publicOnly.person.name.renderAs, "Example Person");

  const preserved = filterByVisibility(source, "shared", { preserveMetadata: true });
  assert.strictEqual(preserved.meta.targetCompany, "Confidential Target");
}

function testOrganizationPresentation() {
  const link = { organizationRef: "registry.example", domainAtTime: "old.example", visibility: "public" };
  const source = {
    schemaVersion: "0.3", meta: { id: "company-test", fileRole: "export-ready" },
    person: { name: { renderAs: "Example" } },
    organizations: {
      "registry.example": {
        name: "Registry Industries", url: "https://registry.example", aliases: ["Registry Labs"],
        description: "Sensitive description", identifiers: [{ system: "domain", value: "registry.example" }],
        location: { city: "Private city", visibility: "private" },
      },
    },
    experience: ["Confidential client", "Original Software"].map((name, i) => ({
      ...link, name, ...(i ? { url: "https://chosen.example" } : {}),
      positions: [{ title: "Advisor", visibility: "public", dateRange: { start: { year: 2020 + i }, visibility: "public" } }],
    })),
    service: [{ ...link, organization: "Volunteer group", kind: "volunteer", role: "Mentor" }],
    education: [{ ...link, institution: "Original School", field: "Operations" }],
    certifications: [{ name: "Certificate", domainAtTime: "old.example", visibility: "public" }],
  };
  const before = structuredClone(source);
  assert.ok(validateStandalone(source), JSON.stringify(validateStandalone.errors));
  const hidden = /registry|old\.example|Sensitive description|Private city|organizationRef|domainAtTime/i;
  for (const output of [filterByVisibility(source), filterByVisibility(source, "public"),
    curateForJob(source, "Advisor")]) {
    assert.doesNotMatch(JSON.stringify(output), hidden);
    assert.ok(validateStandalone(output), JSON.stringify(validateStandalone.errors));
    assert.deepStrictEqual(validateSemantic(output), []);
    assert.strictEqual(output.service[0].organization, "Volunteer group");
    assert.strictEqual(output.education[0].institution, "Original School");
  }
  const json = toJsonResume(source);
  const linkedin = toLinkedInBundle(source);
  const render = toRenderCv(source);
  assert.deepStrictEqual(render.report.errors, []);
  for (const output of [JSON.stringify(json), linkedin, JSON.stringify(render.document)]) {
    assert.doesNotMatch(output, hidden);
    assert.match(output, /Confidential client/);
    assert.match(output, /Original Software/);
  }
  assert.strictEqual(json.work[0].url, undefined);
  assert.strictEqual(json.work[1].url, "https://chosen.example");
  assert.match(linkedin, /Original Software \(https:\/\/chosen.example\)/);
  assert.deepStrictEqual(source, before);
}

function testInvalidVisibilityFailsClosed() {
  const source = {
    person: {
      name: { renderAs: "Example Person" },
      contacts: [{ kind: "email", value: "private@example.com", visibility: "Private" }],
    },
  };
  assert.deepStrictEqual(filterByVisibility(source).person.contacts, []);
  assert.deepStrictEqual(filterByVisibility(source, "public").person.contacts, []);
}

function testCanonicalVariantExport() {
  const exported = toJsonResume({
    person: { name: { renderAs: "Example Person" } },
    experience: [{
      name: "Example",
      positions: [{
        title: "Canonical title",
        titleVariants: [{ title: "Unselected title" }],
        achievements: [{
          statement: "Canonical statement",
          narrativeVariants: [{ statement: "Unselected statement" }],
        }],
      }],
    }],
  });

  assert.strictEqual(exported.work[0].position, "Canonical title");
  assert.deepStrictEqual(exported.work[0].highlights, ["Canonical statement"]);
}

function testExporterServicePolicy() {
  const source = {
    schemaVersion: "0.3",
    meta: { id: "export-policy", fileRole: "export-ready" },
    person: {
      name: { renderAs: "Example Person" },
      photo: { uri: "https://example.com/photo.jpg", visibility: "shared" },
    },
    service: [
      {
        organization: "Community Pantry",
        role: "Volunteer",
        kind: "volunteer",
        description: "Organized weekly deliveries.",
        visibility: "public",
      },
      {
        organization: "Town Council",
        role: "Council Member",
        kind: "elected-office",
        visibility: "public",
      },
    ],
  };

  const jsonResume = toJsonResume(source);
  assert.strictEqual(jsonResume.basics.image, undefined);
  assert.strictEqual(jsonResume.volunteer.length, 1);
  assert.strictEqual(jsonResume.volunteer[0].organization, "Community Pantry");

  const linkedIn = toLinkedInBundle(source);
  assert.match(linkedIn, /Community Pantry/);
  assert.doesNotMatch(linkedIn, /Town Council/);

  const repoRoot = path.resolve(__dirname, "../..");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-export-policy-test-"));
  const fixture = path.join(tempDir, "fixture.ocf.json");
  try {
    fs.writeFileSync(fixture, JSON.stringify(source));
    for (const exporter of ["json-resume.js", "linkedin.js"]) {
      const result = spawnSync(process.execPath, [path.join(repoRoot, "reference/exporters", exporter), fixture], { encoding: "utf8" });
      assert.strictEqual(result.status, 0, result.stderr);
      assert.match(result.stderr, /Warning: skipped 1 visible service entry/);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testRenderCvExportBoundary() {
  const source = {
    schemaVersion: "0.3",
    meta: { id: "rendercv-export", fileRole: "export-ready" },
    person: {
      name: { renderAs: "Example Person" },
      headline: "Security leader",
      summary: "Builds resilient security programs.",
      contacts: [
        { kind: "email", value: "private@example.com", visibility: "private" },
        { kind: "linkedin", value: "https://linkedin.com/in/example-person", visibility: "shared" },
      ],
      locations: [{ city: "Portland", region: "OR", country: "US", visibility: "shared" }],
    },
    experience: [{
      name: "Example Corp",
      positions: [{
        title: "Security Director",
        dateRange: { start: { year: 2022, month: 3 }, end: { present: true } },
        achievements: [{ statement: "Reduced response time by 50%.", visibility: "shared" }],
      }],
    }],
    skills: [
      { name: "Incident Response", category: "domain" },
      { name: "Executive Communication", category: "domain" },
    ],
    education: [{
      institution: "Example University",
      field: "Computer Science",
      degree: "BS",
      dateRange: { end: { year: 2014 } },
    }],
    certifications: [{ name: "Example Certification", issuer: "Example Institute" }],
  };

  const result = toRenderCv(source);
  assert.deepStrictEqual(result.report.errors, []);
  assert.match(result.report.warnings.join("\n"), /Excluded 1 private branch/);
  assert.strictEqual(result.document.cv.name, "Example Person");
  assert.strictEqual(result.document.cv.email, undefined);
  assert.deepStrictEqual(result.document.cv.social_networks, [{ network: "LinkedIn", username: "example-person" }]);
  assert.strictEqual(result.document.cv.sections.Experience[0].end_date, "present");
  assert.deepStrictEqual(result.document.cv.sections.Experience[0].highlights, ["Reduced response time by 50%."]);
  assert.deepStrictEqual(result.document.cv.sections.Skills, [{ label: "Domain", details: "Incident Response, Executive Communication" }]);

  const yaml = toYaml(result.document);
  assert.match(yaml, /^cv:\n/);
  assert.match(yaml, /name: "Example Person"/);
  assert.match(yaml, /end_date: "present"/);
  assert.doesNotMatch(yaml, /private@example\.com/);

  const draft = structuredClone(source);
  draft.meta.fileRole = "candidate-curated";
  draft.openQuestions = [{ question: "Which achievement should lead?" }];
  draft.experience[0].positions[0].achievements[0].narrativeVariants = [{ statement: "Alternate wording" }];
  const refused = toRenderCv(draft);
  assert.strictEqual(refused.report.errors.length, 3);
  assert.match(refused.report.errors.join("\n"), /expected export-ready/);
  assert.match(refused.report.errors.join("\n"), /unresolved open question/);
  assert.match(refused.report.errors.join("\n"), /title\/narrative variant/);

  const rendererControl = structuredClone(source);
  rendererControl.person.summary = "Unsafe #include[secret]";
  assert.match(toRenderCv(rendererControl).report.errors.join("\n"), /Renderer control syntax/);

  const repoRoot = path.resolve(__dirname, "../..");
  const exporter = path.join(repoRoot, "reference/exporters/rendercv.js");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-rendercv-export-test-"));
  try {
    const readyPath = path.join(tempDir, "ready.ocf.json");
    const draftPath = path.join(tempDir, "draft.ocf.json");
    const outputPath = path.join(tempDir, "resume.yaml");
    fs.writeFileSync(readyPath, JSON.stringify(source));
    fs.writeFileSync(draftPath, JSON.stringify(draft));

    const exported = spawnSync(process.execPath, [exporter, readyPath, outputPath], { encoding: "utf8" });
    assert.strictEqual(exported.status, 0, exported.stderr);
    assert.ok(fs.existsSync(outputPath));
    assert.match(exported.stderr, /Experience: 1/);

    const draftOutput = path.join(tempDir, "draft.yaml");
    const rejected = spawnSync(process.execPath, [exporter, draftPath, draftOutput], { encoding: "utf8" });
    assert.strictEqual(rejected.status, 1, rejected.stderr);
    assert.strictEqual(fs.existsSync(draftOutput), false);
    assert.match(rejected.stderr, /Return to curation/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testRenderCvLocalCommand() {
  const parsed = parseRenderArgs(["resume.yaml", "output", "--theme", "harvard", "--formats", "pdf,html", "--stem", "application"]);
  assert.deepStrictEqual(parsed.formats, ["pdf", "html"]);
  assert.strictEqual(parsed.theme, "harvard");

  const args = buildRenderArgs("resume.yaml", "output", parsed);
  assert.deepStrictEqual(args.slice(0, 3), ["render", path.resolve("resume.yaml"), "--quiet"]);
  assert.ok(args.includes("--pdf-path"));
  assert.ok(args.includes("--html-path"));
  assert.ok(args.includes("--dont-generate-png"));
  assert.ok(args.includes("--dont-generate-markdown"));
  assert.deepStrictEqual(args.slice(-2), ["--design.theme", "harvard"]);
  assert.throws(() => parseRenderArgs(["resume.yaml", "output", "--formats", "docx"]), /Unknown output format/);
  assert.throws(() => parseRenderArgs(["resume.yaml", "output", "--formats", " , "]), /at least one output format/);
  assert.throws(() => parseRenderArgs(["resume.yaml", "output", "--stem", "../outside"]), /--stem may contain/);
}

function testInteractiveExportReview() {
  const source = {
    $schema: "https://opencareerformat.org/v0.3/schema.json",
    schemaVersion: "0.3",
    meta: {
      id: "candidate-curated-review",
      version: "one",
      fileRole: "candidate-curated",
      targetRole: "Security Director",
      source: { kind: "authored" },
    },
    person: {
      name: { renderAs: "Review Person" },
      headline: "Security leader",
      summary: "Builds security programs.",
      contacts: [{ kind: "email", value: "review@example.com", visibility: "private" }],
      locations: [{ city: "Portland", region: "OR", visibility: "shared" }],
    },
    experience: [{
      name: "Example Corp",
      positions: [{
        title: "Security Director",
        dateRange: { start: { year: 2022 }, end: { present: true } },
        summary: "Led the security program.",
        achievements: [{
          statement: "Canonical achievement.",
          narrativeVariants: [{ label: "Resume", statement: "Selected resume achievement." }],
        }],
      }],
    }],
    skills: [{ name: "Incident Response", category: "domain" }],
    openQuestions: [{ question: "Is the selected metric approved?" }],
  };
  const repoRoot = path.resolve(__dirname, "../..");
  const reviewer = path.join(repoRoot, "reference/curators/review-for-export.js");
  const exporter = path.join(repoRoot, "reference/exporters/rendercv.js");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-export-review-test-"));
  try {
    const inputPath = path.join(tempDir, "candidate-curated.ocf.json");
    const outputPath = path.join(tempDir, "export-ready.ocf.json");
    const yamlPath = path.join(tempDir, "resume.yaml");
    fs.writeFileSync(inputPath, JSON.stringify(source));

    const unresolvedPath = path.join(tempDir, "unresolved.ocf.json");
    const unresolved = spawnSync(process.execPath, [reviewer, inputPath, unresolvedPath], {
      encoding: "utf8",
      input: "n\n",
    });
    assert.strictEqual(unresolved.status, 1, unresolved.stderr);
    assert.strictEqual(fs.existsSync(unresolvedPath), false);
    assert.match(unresolved.stderr, /stopped with an unresolved open question/);

    const answers = [
      "y", // open question is resolved in the curated content
      "", // keep headline
      "", // keep summary
      "y", // explicitly include private contact in this recipient-specific output
      "", // include location
      "", // include position
      "", // keep role summary
      "", // include achievement
      "2", // choose resume narrative variant
      "", // keep selected achievement wording
      "", // include skill
      "y", // write final file
    ].join("\n") + "\n";
    const reviewed = spawnSync(process.execPath, [reviewer, inputPath, outputPath], {
      encoding: "utf8",
      input: answers,
    });
    assert.strictEqual(reviewed.status, 0, reviewed.stderr);
    assert.ok(fs.existsSync(outputPath), JSON.stringify({ stdout: reviewed.stdout, stderr: reviewed.stderr }));
    const final = JSON.parse(fs.readFileSync(outputPath, "utf8"));
    assert.strictEqual(final.meta.fileRole, "export-ready");
    assert.strictEqual(final.meta.parentFileId, "candidate-curated-review");
    assert.strictEqual(final.person.contacts[0].visibility, "shared");
    assert.strictEqual(final.experience[0].positions[0].achievements[0].statement, "Selected resume achievement.");
    assert.strictEqual(final.experience[0].positions[0].achievements[0].narrativeVariants, undefined);
    assert.strictEqual(final.openQuestions, undefined);
    assert.strictEqual(validateStandalone(final), true, JSON.stringify(validateStandalone.errors));

    const exported = spawnSync(process.execPath, [exporter, outputPath, yamlPath], { encoding: "utf8" });
    assert.strictEqual(exported.status, 0, exported.stderr);
    assert.match(fs.readFileSync(yamlPath, "utf8"), /Selected resume achievement\./);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testReferenceToolSmoke() {
  const source = {
    schemaVersion: "0.3",
    meta: { id: "master-file", version: "one", fileRole: "candidate-master" },
    person: {
      name: { renderAs: "Example Person" },
      headline: "Security leader",
      contacts: [{ kind: "email", value: "private@example.com" }],
    },
    skills: [{ name: "Incident Response", visibility: "shared" }],
    experience: [{
      id: "example",
      name: "Example Corp",
      visibility: "public",
      positions: [{
        id: "security-leader",
        title: "Security Leader",
        visibility: "public",
        achievements: [
          { id: "response", statement: "Improved incident response", visibility: "shared" },
          { id: "public-response", statement: "Published incident response guidance", visibility: "public" },
        ],
      }],
    }],
  };
  const curated = curateForJob(source, "security incident response");
  assert.strictEqual(curated.meta.fileRole, "candidate-curated");
  assert.strictEqual(curated.experience[0].positions[0].achievements[0].id, "response");
  assert.strictEqual(summarizeCuration(source, curated, "shared").privateBranchesExcluded, 1);
  const nestedPrivate = structuredClone(source);
  nestedPrivate.experience.push({
    name: "Private Organization",
    visibility: "private",
    positions: [{
      title: "Private Role",
      visibility: "private",
      achievements: [{ statement: "Private achievement", visibility: "private" }],
    }],
  });
  assert.strictEqual(summarizeCuration(nestedPrivate, curated, "shared").privateBranchesExcluded, 2);
  const linkedIn = toLinkedInBundle(source);
  assert.match(linkedIn, /# LinkedIn Paste Bundle/);
  assert.match(linkedIn, /Published incident response guidance/);
  assert.doesNotMatch(linkedIn, /Improved incident response/);
}

function testCuratorRejectsUnknownFlags() {
  const repoRoot = path.resolve(__dirname, "../..");
  const curator = path.join(repoRoot, "reference/curators/job-description.js");
  const result = spawnSync(
    process.execPath,
    [curator, "--publik-only", "master.json", "job.txt", "output.json"],
    { encoding: "utf8" },
  );
  assert.strictEqual(result.status, 2, result.stderr);
  assert.match(result.stderr, /Unknown option: --publik-only/);
  assert.doesNotMatch(result.stderr, /ENOENT/);
}

function testDateRangeFormatting() {
  assert.strictEqual(formatDateRange({ start: { year: 2020 } }), "2020");
  assert.strictEqual(formatDateRange({ start: { year: 2020 }, end: { present: true } }), "2020 - Present");
  assert.strictEqual(formatDateRange({ start: { year: 2020 }, end: { year: 2024 } }), "2020 - 2024");
}

function testImporterSafety() {
  const text = [
    "Example Person",
    "Example Headline",
    "Example City, ST, US",
    "https://example.social/profile",
    "EXPERIENCE",
    "- Orphan bullet",
    "Example Corp | Engineer | 2020 - 2024",
    "- Role achievement",
    "- Role achievement",
  ].join("\n");
  const originalError = console.error;
  const warnings = [];
  console.error = (message) => warnings.push(message);
  let imported;
  try {
    imported = importResumeText(text, "example-resume.txt");
  } finally {
    console.error = originalError;
  }

  assert.strictEqual(imported.person.contacts[0].visibility, "shared");
  assert.deepStrictEqual(
    imported.experience[0].positions[0].achievements.map((item) => item.statement),
    ["Role achievement", "Role achievement"],
  );
  const achievementIds = imported.experience[0].positions[0].achievements.map((item) => item.id);
  assert.strictEqual(new Set(achievementIds).size, 2);
  assert.deepStrictEqual(validateSemantic(imported), []);
  assert.match(warnings[0], /Skipped 1 bullet/);
}

function testOllamaImportMetadata() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-ollama-test-"));
  const resumePath = path.join(tempDir, "current-resume.txt");
  try {
    fs.writeFileSync(resumePath, "Example Person\n");
    const prompt = buildPrompt({
      mode: "authoring",
      output: "provisional-master",
      resume: resumePath,
    });
    assert.match(prompt, /current-resume\.txt/);
    assert.match(prompt, new RegExp(new Date().toISOString().slice(0, 10)));
    assert.doesNotMatch(prompt, /2026-05-28/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testOllamaStdinHandoff() {
  const repoRoot = path.resolve(__dirname, "../..");
  const script = path.join(repoRoot, "reference/ollama/ocf-local-llm.js");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-ollama-stdin-test-"));
  const fakeOllama = path.join(tempDir, "fake-ollama.cjs");
  const capturePath = path.join(tempDir, "capture.json");
  const resumePath = path.join(tempDir, "private-resume.txt");
  const outputPath = path.join(tempDir, "response.md");
  const sentinel = `PRIVATE_STDIN_SENTINEL_${"x".repeat(200000)}`;

  try {
    fs.writeFileSync(fakeOllama, `#!/usr/bin/env node
const fs = require("fs");
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => { input += chunk; });
process.stdin.on("end", () => {
  fs.writeFileSync(process.env.OLLAMA_CAPTURE_PATH, JSON.stringify({
    args: process.argv.slice(2),
    input,
    noHistory: process.env.OLLAMA_NOHISTORY,
  }));
  process.stdout.write("Fake local response");
});
`);
    fs.chmodSync(fakeOllama, 0o755);
    fs.writeFileSync(resumePath, sentinel);

    const result = spawnSync(process.execPath, [
      script,
      "--mode", "authoring",
      "--model", "test-model",
      "--resume", resumePath,
      "--out", outputPath,
    ], {
      encoding: "utf8",
      env: {
        ...process.env,
        OLLAMA_BIN: fakeOllama,
        OLLAMA_CAPTURE_PATH: capturePath,
      },
    });

    assert.strictEqual(result.status, 0, result.stderr);
    const capture = JSON.parse(fs.readFileSync(capturePath, "utf8"));
    assert.deepStrictEqual(capture.args, ["run", "--nowordwrap", "test-model"]);
    assert.ok(capture.input.includes(sentinel));
    assert.ok(capture.args.every((arg) => !arg.includes("PRIVATE_STDIN_SENTINEL")));
    assert.strictEqual(capture.noHistory, "1");
    assert.strictEqual(fs.readFileSync(outputPath, "utf8"), "Fake local response\n");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testSemanticReferences() {
  const valid = {
    sourceArtifacts: [{ id: "resume" }],
    experience: [{ id: "role", name: "Example" }],
    talkingPoints: [{ id: "point", statement: "Point", supportingItemIds: ["role"] }],
  };
  assert.deepStrictEqual(validateSemantic(valid), []);

  const invalid = {
    talkingPoints: [{ id: "point", statement: "Point", supportingItemIds: ["missing"] }],
  };
  assert.match(validateSemantic(invalid)[0].message, /missing any-id/);

  const cycle = {
    talkingPoints: [
      { id: "one", statement: "One", supersededById: "two" },
      { id: "two", statement: "Two", supersededById: "one" },
    ],
  };
  assert.strictEqual(validateSemantic(cycle).filter((item) => /supersession cycle/.test(item.message)).length, 1);

  const child = {
    meta: { parentFileId: "parent-file" },
    talkingPoints: [{ id: "point", statement: "Point", supportingItemIds: ["parent-item"] }],
  };
  assert.deepStrictEqual(validateSemantic(child), []);

  const missingOrganization = {
    experience: [{ id: "role", name: "Example", organizationRef: "missing.example" }],
  };
  assert.match(validateSemantic(missingOrganization)[0].message, /missing organization-key/);
}

function testValidatorCli() {
  const repoRoot = path.resolve(__dirname, "../..");
  const validator = path.join(repoRoot, "reference/validator/validate.js");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-validator-test-"));
  const malformedPath = path.join(tempDir, "malformed.json");
  const validPath = path.join(tempDir, "valid.json");
  const unknownPath = path.join(tempDir, "unknown-and-dangling.json");

  try {
    fs.writeFileSync(malformedPath, "{not json\n");
    fs.writeFileSync(validPath, JSON.stringify({
      $schema: "https://opencareerformat.org/v0.3/schema.json",
      schemaVersion: "0.3",
      person: { name: { renderAs: "Example Person" } },
    }));
    fs.writeFileSync(unknownPath, JSON.stringify({
      $schema: "https://opencareerformat.org/v0.3/schema.json",
      schemaVersion: "0.3",
      person: { name: { renderAs: "Example Person" } },
      talkingPoints: [{ id: "point", statement: "Point", supportingItemIds: ["missing"] }],
      futureField: true,
    }));

    const batch = spawnSync(process.execPath, [validator, malformedPath, validPath], { encoding: "utf8" });
    assert.strictEqual(batch.status, 1, batch.stderr);
    assert.match(batch.stdout, /malformed\.json: FAIL/);
    assert.match(batch.stdout, /valid\.json: PASS/);
    assert.doesNotMatch(batch.stderr, /SyntaxError/);

    const warnUnknown = spawnSync(
      process.execPath,
      [validator, "--warn-unknown", unknownPath],
      { encoding: "utf8" },
    );
    assert.strictEqual(warnUnknown.status, 1, warnUnknown.stderr);
    assert.match(warnUnknown.stdout, /Unknown-property warnings/);
    assert.match(warnUnknown.stdout, /missing any-id/);

    const filter = path.join(repoRoot, "reference/cli/filter-private.js");
    const refused = spawnSync(process.execPath, [filter, unknownPath], { encoding: "utf8" });
    assert.strictEqual(refused.status, 1, refused.stderr);
    assert.match(refused.stderr, /Refusing to filter/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testFilterExtensionWarning() {
  const repoRoot = path.resolve(__dirname, "../..");
  const filter = path.join(repoRoot, "reference/cli/filter-private.js");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-extension-filter-test-"));
  const mixedPath = path.join(tempDir, "mixed.ocf.json");
  const removedPath = path.join(tempDir, "removed.ocf.json");
  const survivingValue = "SURVIVING_EXTENSION_VALUE";
  const privateValue = "PRIVATE_EXTENSION_VALUE";
  const invalidValue = "INVALID_VISIBILITY_VALUE";

  try {
    const base = {
      $schema: "https://opencareerformat.org/v0.3/schema.json",
      schemaVersion: "0.3",
      person: { name: { renderAs: "Example Person" } },
    };
    fs.writeFileSync(mixedPath, JSON.stringify({
      ...base,
      extensions: {
        "one.example.com": { note: survivingValue },
        "two.example.com": { visibility: "shared", nested: { note: "Surviving payload two" } },
        "public.example.com": { visibility: "public", nested: { note: "Public payload" } },
        "private.example.com": { visibility: "private", secret: privateValue },
        "invalid.example.com": { visibility: "Private", secret: invalidValue },
      },
    }));

    const mixed = spawnSync(process.execPath, [filter, mixedPath], { encoding: "utf8" });
    assert.strictEqual(mixed.status, 0, mixed.stderr);
    const filtered = JSON.parse(mixed.stdout);
    assert.deepStrictEqual(Object.keys(filtered.extensions).sort(), ["public.example.com", "two.example.com"]);
    assert.strictEqual(filtered.extensions["two.example.com"].nested.note, "Surviving payload two");
    assert.strictEqual(filtered.extensions["public.example.com"].nested.note, "Public payload");
    assert.strictEqual(filtered.meta.fileRole, "candidate-curated");
    assert.strictEqual(filtered.meta.source.kind, "converted");
    assert.strictEqual(validateStandalone(filtered), true, JSON.stringify(validateStandalone.errors));
    assert.match(mixed.stderr, /5 unknown extension namespaces were encountered/);
    assert.doesNotMatch(mixed.stderr, /one\.example\.com|two\.example\.com/);
    assert.doesNotMatch(mixed.stderr, new RegExp(`${survivingValue}|${privateValue}|${invalidValue}`));

    const publicFiltered = filterByVisibility(JSON.parse(fs.readFileSync(mixedPath, "utf8")), "public");
    assert.deepStrictEqual(Object.keys(publicFiltered.extensions), ["public.example.com"]);
    assert.strictEqual(publicFiltered.extensions["public.example.com"].nested.note, "Public payload");

    fs.writeFileSync(removedPath, JSON.stringify({
      ...base,
      extensions: {
        "private.example.com": { visibility: "private", secret: privateValue },
        "invalid.example.com": { visibility: "Private", secret: invalidValue },
      },
    }));
    const removed = spawnSync(process.execPath, [filter, removedPath], { encoding: "utf8" });
    assert.strictEqual(removed.status, 0, removed.stderr);
    assert.deepStrictEqual(JSON.parse(removed.stdout).extensions, {});
    assert.match(removed.stderr, /2 unknown extension namespaces were encountered/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function testStandaloneValidator() {
  const repoRoot = path.resolve(__dirname, "../..");
  const schema = JSON.parse(fs.readFileSync(path.join(repoRoot, "schema.json"), "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validateCanonical = ajv.compile(schema);
  const examples = [
    "spec/examples/maria-reyes/maria-reyes-revision-6.ocf.json",
    "spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json",
  ];
  for (const example of examples) {
    const document = JSON.parse(fs.readFileSync(path.join(repoRoot, example), "utf8"));
    assert.strictEqual(validateStandalone(document), validateCanonical(document), example);
    assert.strictEqual(validateStandalone(document), true, JSON.stringify(validateStandalone.errors));
  }

  const invalidCases = [
    { schemaVersion: "0.3", person: {} },
    { schemaVersion: "0.3", person: { name: { renderAs: "Example" } }, futureField: true },
    { schemaVersion: "0.3", person: { name: { renderAs: "Example" } }, meta: { lastModified: "2026-02-30" } },
    { schemaVersion: "0.3", person: { name: { renderAs: "Example" }, photo: { value: "not a URI" } } },
  ];
  for (const document of invalidCases) {
    assert.strictEqual(validateStandalone(document), validateCanonical(document), JSON.stringify(document));
    assert.strictEqual(validateStandalone(document), false, JSON.stringify(document));
    assert.ok(validateStandalone.errors.length > 0);
  }
}

function testContextProfile() {
  const repoRoot = path.resolve(__dirname, "../..");
  const script = path.join(repoRoot, "reference/context/ocf-context.js");
  const master = path.join(repoRoot, "spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json");
  const profile = path.join(repoRoot, "reference/context/career-summary.profile.json");
  const build = spawnSync(process.execPath, [script, "build", master, profile], { encoding: "utf8" });
  assert.strictEqual(build.status, 0, build.stderr);

  const view = JSON.parse(build.stdout);
  assert.strictEqual(view.context.format, "ocf-context-view");
  assert.strictEqual(view.context.authoritative, false);
  assert.ok(view.context.omitted.some((item) => item.path.endsWith(".longform") && item.itemId === "mhs-ransomware-2024"));

  const reflectionId = "meridian-health-systems-director-of-cybersecurity-never-on-resume-story-reflection";
  const reflection = findById(view.ocf, reflectionId);
  assert.ok(reflection);
  assert.strictEqual(reflection.text, undefined);

  const get = spawnSync(process.execPath, [script, "get", master, reflectionId], { encoding: "utf8" });
  assert.strictEqual(get.status, 0, get.stderr);
  const retrieved = JSON.parse(get.stdout);
  assert.strictEqual(retrieved.context.format, "ocf-context-item");
  assert.match(retrieved.item.text, /parking garage/);
}

function testPythonCli() {
  const repoRoot = path.resolve(__dirname, "../..");
  const script = path.join(repoRoot, "reference/cli/ocf.py");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ocf-python-cli-test-"));
  const fixture = path.join(tempDir, "fixture.ocf.json");
  const environment = { ...process.env, NODE: process.execPath };

  try {
    fs.writeFileSync(fixture, JSON.stringify({
      $schema: "https://opencareerformat.org/v0.3/schema.json",
      schemaVersion: "0.3",
      meta: { id: "python-cli-fixture", fileRole: "candidate-master" },
      person: {
        name: { renderAs: "Example Person" },
        contacts: [{ kind: "email", value: "private@example.com" }],
      },
    }));

    const summary = spawnSync("python3", [script, fixture], { encoding: "utf8", env: environment });
    assert.strictEqual(summary.status, 0, summary.error?.message || summary.stderr);
    assert.match(summary.stdout, /name: Example Person/);

    const validation = spawnSync("python3", [script, "validate", fixture], { encoding: "utf8", env: environment });
    assert.strictEqual(validation.status, 0, validation.error?.message || validation.stderr);
    assert.match(validation.stdout, /PASS/);

    const filter = spawnSync("python3", [script, "--filter", "private", fixture], { encoding: "utf8", env: environment });
    assert.strictEqual(filter.status, 0, filter.error?.message || filter.stderr);
    const filtered = JSON.parse(filter.stdout);
    assert.deepStrictEqual(filtered.person.contacts, []);
    assert.strictEqual(filtered.meta.fileRole, "candidate-curated");
    assert.strictEqual(filtered.meta.parentFileId, "python-cli-fixture");
    assert.strictEqual(filtered.meta.source.kind, "converted");

    const missing = spawnSync("python3", [script, path.join(tempDir, "missing.ocf.json")], { encoding: "utf8", env: environment });
    assert.strictEqual(missing.status, 1);
    assert.match(missing.stderr, /Error: .*missing\.ocf\.json: file not found/);
    assert.doesNotMatch(missing.stderr, /Traceback/);

    const malformedPath = path.join(tempDir, "malformed.ocf.json");
    fs.writeFileSync(malformedPath, '{"schemaVersion":');
    const malformed = spawnSync("python3", [script, malformedPath], { encoding: "utf8", env: environment });
    assert.strictEqual(malformed.status, 1);
    assert.match(malformed.stderr, /Error: .*malformed\.ocf\.json: invalid JSON at line 1, column 18/);
    assert.doesNotMatch(malformed.stderr, /Traceback/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function findById(value, id) {
  if (Array.isArray(value)) {
    for (const item of value) {
      const match = findById(item, id);
      if (match) return match;
    }
    return null;
  }
  if (!value || typeof value !== "object") return null;
  if (value.id === id) return value;
  for (const child of Object.values(value)) {
    const match = findById(child, id);
    if (match) return match;
  }
  return null;
}
