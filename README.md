# Open Career Format (OCF)

[Other languages](spec/language-and-translation.md#documentation-language-gateways)

<p align="center">
  <img src="spec/assets/ocf-logo.png" alt="Open Career Format logo" width="160">
</p>

A candidate-owned, portable file format for preserving career history and curating targeted resumes, cover letters, public profiles, and exports to other systems.

The candidate is the authority. The OCF is the record they have chosen to preserve. The file captures what the person knows at a point in time. They can [consolidate later conversations and corrections](spec/updating-an-ocf.md) whenever they choose.

**OCF is an idea as much as it is a file format.**

You can store your career history anywhere. We've designed OCF to help you capture, preserve and use that history in your own words and your own voice.

Whether you use OCF as your system of record or for specific tasks is entirely up to you.

## Use OCF

- **Put your career history into OCF:** start at [opencareerformat.org](https://opencareerformat.org/). Environments that support skills can use the [OCF Start skill](skills/ocf-start/SKILL.md); ordinary chat windows can use the [application bootstrap prompt](prompts/application-bootstrap.md).
- **[Build your first resume](spec/building-your-first-resume.md)** from school, work or volunteering with the [first resume prompt](prompts/building-your-first-resume.md). Follow a nurse two years into her first job.
- **[Take stock of your career](spec/taking-stock.md)** at a quarterly or annual review, or use the [milestone prompt](prompts/taking-stock.md) to record what changed.
- **Integrate OCF into your product:** start with the [current schema](schema.json), [semantic integrity contract](spec/semantic-integrity.md), [OCF Schema Field Guide](spec/schema-field-guide.md), [implementer quick reference](spec/implementer-quick-reference.md), and [reference implementations](reference/README.md).

## See OCF Used

Follow [Maria Reyes through repeated conversations](spec/examples/maria-reyes/conversation.md) that create, reuse, and improve the same career-memory file. Continue [Inside Maria's OCF](spec/examples/maria-reyes/inside-the-ocf.md) to inspect the resulting JSON, then read the [OCF Design Guide](spec/design-guide.md) and [OCF Schema Field Guide](spec/schema-field-guide.md).

[Browse Maria’s record by ID](reference/cli/README.md#inspect-one-level-at-a-time) or [compare two revisions](reference/validator/README.md#portable-review-summary). For model-assisted retrieval, see [two questions for the same record](spec/context-profiles.md#two-questions-for-the-same-record).

This repository contains the schema, prompts, skills, mappings, examples, and reference implementations behind OCF.

OCF is currently at **v0.3** and should be treated as pre-1.0 beta. The current schema URL is <https://opencareerformat.org/schema.json>; this alias may change as feedback comes in. Tools that need stability should pin to a versioned schema URL such as <https://opencareerformat.org/v0.3/schema.json>. Breaking changes may occur before 1.0 and will be documented in the changelog.

Published documentation, prompts, skills, and guidance use the latest version. Earlier versions and changes remain available in Git history. For the schema, use the latest version unless you need to pin a specific schema version for validation or compatibility. Version-pinned teaching examples, such as the Maria Reyes OCF 0.3 set, remain valid against the schema they declare and are not automatically migrated to each new release.

## Repository Layout

This repository deliberately separates three different kinds of artifact:

```
spec/             # THE OPEN SCHEMA — what gets versioned, cited, and adopted.
  schema.json     # The JSON Schema definition for OCF files.
  design-guide.md # Five principles for preserving your career history.
  building-your-first-resume.md # First resume guide and worked nursing example.
  taking-stock.md # A guide to recording career milestones privately.
  schema-field-guide.md # Detailed field conventions, examples, and pitfalls.
  implementer-quick-reference.md # Compact field tiers and tool behavior guidance.
  semantic-integrity.json # Machine-readable whole-document ID/reference classifications.
  semantic-integrity.md # Implementer rules for IDs, references, lineage, and cycles.
  usage-patterns.md # File roles: candidate-owned master, curated/export-ready files, third-party working files, etc.
  v0.3-planning.md # Decision record for the v0.3 schema.
  v0.4-planning.md # Career preservation priorities, evidence from v0.3 and open schema questions.
  examples/       # Canonical example OCF files.

schema.json       # Current schema alias, suitable for new files and tools that want "latest".
schema-core.json  # Generated starter/core projection for LLMs and first-time OCF creation.
llms.txt          # LLM/tool site map pointing to the guide, schemas, skills, and prompts.

prompts/          # OPTIONAL OPERATING GUIDANCE — LLM/coach/curator prompts that can evolve separately.
  application-bootstrap.md # Single-fetch first-session prompt for resume + job-description help.
  application-bootstrap-experimental.md # Incubating application workflow changes, not canonical guidance.
  authoring.md    # Prompt for creating or updating a master OCF or proposed update set.
  capture.md      # Prompt for preserving a moment or unfinished thought while it is fresh.
  building-your-first-resume.md # Prompt for a first resume or the first since graduation.
  taking-stock.md # Prompt for quarterly, annual, and other milestone reviews.
  coaching.md     # Prompt for discovering story, voice, goals, boundaries, and reflection.
  consolidation.md # Reconcile accumulated conversations and drafts with a saved master.
  curation.md     # Prompt for target-specific filtering, questioning, ranking, and improvement.
  interview-prep-questions.md # Reusable questions and canonical reflection kinds.
  llm-operating.md # Baseline instruction set for conversational OCF use.
  profile-and-bio.md # Guidance for LinkedIn, About pages, and professional bios.

skills/           # OPTIONAL AGENT WORKFLOWS — packaged skills for Codex,
                  # Claude Code, Cursor, and similar tools.
  ocf-start/      # Front-door router: what do you have, and what are you trying to do?
    references/   # Bundled local setup guidance loaded only when needed.
  ocf-export-career-ops/ # Bootstrap new Career-Ops files when its OCF connector is unavailable.

mappings/         # CROSS-FORMAT DOCS — prose-only specifications for how OCF
                  # maps to / from neighbouring formats (JSON Resume, LER-RS,
                  # Schema.org, LinkedIn export). No code, just specifications.

reference/        # REFERENCE IMPLEMENTATIONS — code that is NOT part of the
                  # schema but proves it works end-to-end.
  validator/      # A small Node-based JSON Schema validator.
  context/        # Local context-profile views and item retrieval for large masters.
  curators/       # Master OCF -> proposed improvements and/or export-ready input.
  exporters/      # Export-ready input -> files (PDF, HTML, JSON Resume, LER-RS, ...).
  importers/      # other-format -> OCF converters.

tools/            # REPOSITORY MAINTENANCE — schema/doc generators and consistency checks.
```

The split is intentional. Anyone who wants to use OCF can read `spec/` and ignore the rest. Anyone building their own tool leveraging OCF can ignore as much of `reference/` as they'd like. Anyone bridging OCF to another format goes to `mappings/` for the mapping notes and `reference/exporters/` for one possible implementation.

## Project Boundaries

OCF is a candidate-owned career-memory format. It defines what can be preserved and exchanged while leaving interviewing, matching, rendering, and application workflow to tools built around it. The [OCF Design Guide](spec/design-guide.md) explains why these choices matter. The [usage patterns](spec/usage-patterns.md) define master, curated, export-ready, and third-party file roles.

Validation checks structure, not truth or shareability. A valid OCF can still contain false, stale, or private material. The person remains responsible for reviewing every word and deciding what leaves their private file; see [SECURITY.md](SECURITY.md) and the guide's caveats before sharing anything.

## Conventions for Tools

See [Propose and apply an OCF update](spec/updating-an-ocf.md) for targeted changes to an existing master, including how to identify the starting revision, review a proposal, and validate the complete result. OCF v0.3 does not define a separate update-file format.

The reference prompts ([`prompts/README.md`](prompts/README.md)) carry the full operating guidance. Three conventions matter enough to repeat here:

- **Encourage versioning.** The master OCF accumulates over years. Tools should encourage git, cloud document history, encrypted backups, or another versioning system, so users can recover from bad imports and compare changes.
- **Use descriptive dated filenames for generated artifacts**, such as `curated/acme-ciso-2026-05-21.ocf.json` or `exports/acme-ciso-resume-2026-05-21.pdf`, so users can tell which file belongs to which target and what version went out the door. Do not name a throwaway or unaccepted import artifact as a master file.
- **Preserve fields you do not own.** Tools that write back to the master should preserve IDs, provenance, source artifact references, and vendor extensions. A curated/export-ready file may intentionally omit content, but it should remain labeled as non-master and should never overwrite the master accidentally.

## Feedback and Contributions

If the schema cannot express something your tool, mapping, or workflow needs, [open an issue](https://github.com/opencareerformat/opencareerformat/issues/new/choose) with the concrete use case: what you were trying to preserve, curate, export, or exchange, and why the existing shape failed. See [CONTRIBUTING.md](CONTRIBUTING.md) for how proposals are received and decided, including what tends to land and what gets declined. For open-ended questions, use [Discussions](https://github.com/opencareerformat/opencareerformat/discussions).

## Validating an OCF File

```bash
cd reference/validator
npm ci             # one-time, installs the pinned validator dependencies
node validate.js   # recursively validates spec/examples/ against each file's declared schema version
```

Or from the repo root:

```bash
node reference/validator/validate.js
```

The reference validator checks structure and, for v0.3, semantic integrity such as ID uniqueness and references. The person decides whether the account is accurate. Prefer local validation for private career data.

## License

OCF is dual-licensed. The specification, mappings, prompts, skills, examples, and project documentation are licensed under [Creative Commons Attribution 4.0 International](LICENSE-spec) (CC BY 4.0). The reference implementations (everything in `reference/`) are licensed under the [MIT License](LICENSE-code). See [LICENSING.md](LICENSING.md) for the umbrella explainer.

## Status

OCF is currently a research-stage, pre-1.0 beta open schema. The format is small enough to experiment with, but actual use depends on the tooling ecosystem maturing around it. Contributions, critiques, and exporter implementations are welcome.
