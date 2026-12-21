# Changelog

Notable changes to the Open Career Format specification, guidance, and reference implementations are summarized here by outcome. This is not an exhaustive record of every documentation, prompt, or editorial revision. Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

OCF follows relaxed semver in the 0.x series — small breaking changes are documented here but possible between minor versions. From v1.0 onward, minor versions are additive only.

## 2026-12-20

### Fixed

- Reference exporters preserve each entry’s chosen employer name and no longer pull websites from the organization registry. Shared and public projections omit the registry, its keys and historical domains to avoid disclosing identities behind generalized labels.

### Changed

- Simplified the [homepage](https://opencareerformat.org/) and [v0.3 prompts](prompts/README.md). The guidance focuses on the person’s immediate goal, invites well-timed observations and helps preserve details in their own words for future recall and resumes. [OCF Start](skills/ocf-start/SKILL.md) now skips save offers when the person declines, defers updates or asks for read-only help.

## 2026-12-19

### Added

- Added [read-only advisory lint checks](reference/cli/README.md#advisory-checks-for-v03). Inspection now shows dates on supporting facts, separate source and talking point lists, and attribution and review notes for selected wording. [Preservation trials](reference/experiments/README.md) exercise an isolated v0.4 prototype.
- Added [Building Your First Resume](spec/building-your-first-resume.md), a [companion prompt](prompts/building-your-first-resume.md) and a [fictional nurse’s OCF v0.3 file](spec/examples/elena-park.ocf.json) showing growth in one role without using patient information.

## 2026-12-16

### Added

- Added [Taking Stock of Your Career](spec/taking-stock.md) and a [milestone prompt](prompts/taking-stock.md) alongside [brief capture](prompts/capture.md) and [consolidation](prompts/consolidation.md). Updated guidance on preserving candidate wording, interpreting corrections and keeping disclosure decisions separate.
- Extended [Maria’s example](spec/examples/maria-reyes/conversation.md#two-fridays-one-year-apart) with two private observations in the same role and a separate revision completing her item IDs.
- Added [read-only inspection](reference/cli/README.md) by level and ID, plus [selective JSON views](reference/context/README.md) for roles, evidence and wording.
- Added [portable review summaries](reference/validator/README.md#portable-review-summary) and separate reporting of ID maintenance. Authorized master revisions can fill missing achievement IDs without changing existing IDs or references.
- Distributed the v0.3 semantic validator as a standalone CommonJS file and separated comparison from CLI and AJV setup. The [portable modules](reference/validator/README.md) accept version-matched inputs and run without installed packages.
- Distinguished a proposed master revision from an external review child in [update guidance](spec/updating-an-ocf.md#review-copy-identity). The comparison report flags omissions and lineage concerns for review.

## 2026-08-04

### Changed

- Hardened reference visibility projections by pruning unreferenced organizations, omitting source metadata from derived output by default, and limiting the LinkedIn paste bundle to public visibility-bearing items.
- Synchronized evidence-gap, formal-status, disclosure, and untrusted-source rules across the application, curation, and operating prompts, with a CI regression check for the shared clauses.
- Updated reusable-skill guidance for installation, local setup, targeted master updates, and preservation of useful first-person source material.
- Clarified how conversation artifacts, corrections, productive disagreement, and human-readable IDs support durable career memory; recorded provider-neutral patch sets as a non-normative v0.4 consideration.
- Strengthened documentation examples and checks so canonical JSON excerpts remain valid and synchronized, and improved generated-document navigation and rendering.
- Clarified the Career-Ops boundary: the installed connector owns its pinned five-file projection and reviewed refresh behavior, while the OCF-side skill is a one-way bootstrap fallback and does not project `aiInstructions`, JD collections, application artifacts, or writing samples.
- Defined and enforced the semantic-integrity contract for document-wide IDs, typed references, lineage, and supersession cycles, with generated-validator checks in CI.
- Made reference curators reject unknown command-line flags instead of silently ignoring them.
- Improved reference CLI input errors, visibility-exclusion summaries, dependency loading, and conservative service-export warnings.
- Hardened the local Ollama reference workflow by streaming prompts through standard input instead of process-visible command arguments.
- Added standalone-validator regeneration and freshness verification to CI.
- Added non-normative v0.4 considerations for organization visibility, stable identity for position-nested projects, compensation cadence, versioned starter schemas, contact validation, and `aiInstructions` trust semantics.
- Made generic visibility filtering fail closed for opaque object paths, including extension namespaces without explicit valid visibility, while retaining schema-indexed structural paths.
- Made the private-filter CLI create fresh `candidate-curated` metadata instead of copying source metadata.
- Clarified that review status is item-scoped and separate from corroboration, and that downstream tools should promote reusable longform details into reviewed supporting facts instead of inferring stronger claims.
- Refreshed Career-Ops guidance for its current repository, separate code and candidate-data roots, five candidate-owned projection files, and the non-OCF-managed triage brief.

## 2026-07-19

### Changed

- Extended the profile-and-bio workflow to keep a consistent factual spine across audience-specific public surfaces and to allow broader professional-brand conversations without treating website, publishing, marketing, or visual-brand decisions as OCF career memory.
- Narrowed the curation prompt's profile-writing language so broader public self-description routes cleanly to the dedicated profile-and-bio workflow.

## 2026-07-18

### Changed

- Added a profile-and-bio workflow for LinkedIn, website About pages, professional bios, speaker bios, and similar public self-description using an existing OCF without defaulting to resume-style evidence gathering.
- Made OCF Start a continuing router across workflow changes, added conditional continuity checkpoints, and published a generated SHA-256 manifest so installed skills can notice newer canonical copies without silently updating themselves.

## 2026-07-17

### Changed

- Added a visible pre-export evidence summary to application and curation guidance so models carry supported points, under-evidenced areas, confirmed gaps, privacy decisions, and target-aware variants from analysis into outward-facing drafts.
- Made named legal, regulatory, licensure, clearance, and certification claims require direct support rather than inference from adjacent facts, and clarified that permission to disclose private information does not make an unsupported claim supported.
- Made story elicitation prefer concrete gaps and conversation seams, with the broad never-on-a-resume question retained as a first-session fallback when no useful first-person memory emerged naturally.
- Added a non-normative v0.4 question-lifecycle direction so future OCF files can distinguish open, deferred, declined, answered, confirmed-gap, and no-longer-relevant questions without depending on prior chat context.

## 2026-07-16

### Changed

- Reorganized the documentation path into Maria Reyes in practice, the JSON behind Maria's conversations, an OCF Design Guide, and a detailed OCF Schema Field Guide. The Design Guide is now generated from Markdown, and old public guide URLs redirect to their replacements.
- Made Maria and the assistant visually distinct in the rendered conversation example while retaining explicit speaker labels.
- Separated provisional file creation, stable claim capture, deferred open questions, and accumulated claim enrichment into distinct Maria implementation lessons.

## 2026-07-15

### Changed

- Added a reconstructed Maria Reyes revision 1 to show the provisional OCF produced by Conversation One, with an explicit note that it was rebuilt from the retained source material rather than recovered from Git history.
- Corrected Maria example teaching details: separated composite excerpts by their real OCF locations, aligned revision 6 with Conversation Six, replaced an informal reflection path with its stable ID, and simplified transcript heading structure. Updated context retrieval to distinguish stable item IDs from ID references.
- Refocused the Maria implementation-details page on conversation-to-JSON lessons and exact revision 6-to-7 changes, with links back to the canonical conversations and automated checks for the new excerpts.
- Clarified user-selected LLM privacy boundaries, an optional archivist/drafter isolation pattern, OCF's lack of a current verification mechanism, and jurisdiction-dependent responsibilities for third-party working files.
- Made the private-filter CLI warn on stderr when unknown extension namespaces survive generic visibility filtering, without exposing namespace names or payload values or corrupting JSON stdout.
- Replaced synchronized Spanish documentation with static Spanish, French, German, Portuguese, and Japanese language gateways that defer to the current canonical English guidance.
- Clarified that reference visibility filtering cannot determine whether arbitrary unknown extension payloads are safe to share; users and extension-aware curators retain that decision.
- Made the application bootstrap handle missing target or career evidence conservatively, fail honestly when its canonical URL cannot be retrieved, and suggest a stable master filename when returning a complete JSON file.
- Added non-normative v0.4 considerations for date correctness, stable file IDs, selective non-empty requirements, lightweight item identity, simpler certification issuers, and whether lightly proven grant/funding fields should return to extension incubation.
- Corrected Maria Reyes's structured GPA and removed unnecessary fictional thesis and publication material from both frozen OCF revisions.
- Made local core checks detect a stale generated projection, added a bounded Python CLI smoke test, counted schema-default visibility in curator summaries, and documented the reference validator's local schema and dependency assumptions.
- Clarified that a missing or unknown `meta.fileRole` remains unclassified and untrusted until the controlling user identifies the workflow.
- Made visibility filtering fail closed when an object carries an invalid explicit visibility value.
- Made imported generic social links default to shared rather than public, and stopped orphan resume bullets from being assigned to the first role.
- Made unknown employment end dates remain unknown instead of rendering them as Present.
- Made the validator continue after malformed input files and retain semantic checks in `--warn-unknown` mode.
- Added an explicit current-schema-copy consistency check and broadened deterministic reference behavior tests.
- Corrected contributor, licensing, planning, reference-tool, and organization-example documentation drift found during a repository-wide review.

## 2026-07-14

### Changed

- Reorganized the Maria Reyes teaching set around one conversation-first entry page, with complete OCF revisions before and after Conversation Seven, two target job descriptions, selected full transcripts, and separate implementation details.
- Pinned the Maria teaching set to OCF 0.3 so later schema releases do not require rewriting a stable example narrative.
- Made the reference validator discover nested example files and validate each example against its declared local versioned schema.

## 2026-07-13

### Changed

- Clarified the two Career-Ops integration paths: a standalone one-way OCF export and a planned bidirectional installed plugin that uses OCF as the local career-memory backend while preserving Career-Ops ownership of search workflow and runtime state.

## 2026-07-12

### Added

- Added a dependency-free `reference/context/ocf-context.js` proof of concept for local context profiles, explicit withheld-content manifests, and full-item retrieval by stable ID.
- Added a context-profile design note explaining selective loading, explicit omission, local configuration boundaries, and why the first conservative profile is a proof rather than a compression target.
- Generated `schema-core.json` as a strict projection of the full schema, with CI checks that the application-bootstrap starter validates against both shapes.
- Added a compact generated schema index for visibility defaults and local reference semantics; the reference validator now reports duplicate IDs, dangling local references, and supersession cycles.
- Added focused reference behavior tests for private-default filtering, canonical variant export, and semantic references.

- Added initial OCF skills for local-agent workflows: `ocf-start` routes users to the right prompt or workflow, and `ocf-setup` organizes local master, backup, source, and output folders. Skills use the same OCF guidance as prompts; they add file management for agents that can work locally.
- Added `ocf-export-career-ops`, a skill for creating or updating a Career-Ops workspace from OCF while keeping transient job-search preferences out of the OCF master unless the user asks to save them.
- Added an OCF and Career-Ops integration page describing simple file export, deeper curator/exporter possibilities, and the boundary between career memory and job-search workflow state.
- Added story-to-bullet prompt guidance for expanding resume bullets into before-state, stakes, agency, defensible metrics, downstream impact, and audience-appropriate output shapes without pressuring users to invent numbers.

### Changed

- Made the minimal private filter, curator, and exporters honor schema-declared visibility defaults without adding runtime dependencies.
- Made visibility filtering remove references to locally defined items removed by the same filter, preventing private source artifacts or other private targets from leaving dangling pointers.
- Made reference exporters use canonical fields and warn about unresolved title/narrative variants instead of silently choosing the first variant.
- Clarified that optional, local, user-controlled configuration may hold tool operating preferences while career-authoritative state remains in the OCF; added the v0.4 context-profile direction as a precursor to physical sharding.

## [0.3.0] — 2026-06-15

This is a clean-language schema update. It includes small breaking changes from v0.2; old files should be migrated before validating against v0.3.

### Breaking changes

- Removed `meta.fileRole: "imported-starter"`. A first-pass file that is becoming the user's working career memory should use `meta.fileRole: "candidate-master"` with imported or LLM-mined durable items marked `reviewStatus: "unreviewed"` or `"needs-review"` until accepted.
- Removed overlapping `meta.variant` and `meta.canonical` fields. Use `meta.fileRole` as the single file lifecycle/control field; use `targetRole`, `targetCompany`, `parentFileId`, `parentVersion`, and `lineageNotes` for targeted child files.
- Replaced the earlier derived-file lineage names: `meta.derivedFrom` -> `meta.parentFileId`, `meta.derivedFromVersion` -> `meta.parentVersion`, and `meta.derivationNotes` -> `meta.lineageNotes`.
- Removed lifecycle-like `meta.source.kind` values such as `derived`; use `fileRole` plus `parentFileId`, `parentVersion`, and `lineageNotes` for curation/export lineage. `source.kind` now records origin mechanics such as `authored`, `imported`, `converted`, `merged`, or `translated`.
- Removed legacy scalar subject contact fields: `person.email`, `person.phone`, `person.linkedin`, `person.github`, and `person.website`. Also removed single-contact and LinkedIn scalar shortcuts from references and supervisors. Use the relevant `contacts[]` array with explicit `kind`, `value`, and `visibility` for contact methods.
- Changed `aiInstructions` from a bare string to an object with `text` and `visibility` so generic visibility filters can remove it without field-name inference.
- Replaced companion visibility fields (`legalNameVisibility`, `photoVisibility`, `dateOfBirthVisibility`, `nationalityVisibility`, `maritalStatusVisibility`, `genderVisibility`, and `notesVisibility`) with object-valued fields that carry their own `visibility`.
- Replaced `dateRange.dateIsPrivate` with `dateRange.visibility`, defaulting to `shared`, so date suppression uses the same visibility mechanism as other private-capable objects.

### Added

- Added item-level `reviewStatus` for durable user-facing and user-quoted material. Tools should treat missing `reviewStatus` on imported, inferred, or LLM-mined durable items as `unreviewed`.
- Added top-level `talkingPoints` for reusable, evidence-backed career framings. Existing incubating `extensions.user.local.candidateTalkingPoints` items should migrate here.
- Added top-level `positioningVariants` for target-aware person-level headlines and summaries. `person.headline` remains the default general headline.
- Added `supersededById` alongside item review fields so superseded items can point to their replacement.
- Added optional IDs to more durable array items so tools can make more surgical updates and cross-references.
- Clarified that `supportingItemIds` values must resolve to stable local item IDs, and that tools should validate referential integrity even when JSON Schema cannot.
- Added `co-led` to achievement attribution roles.
- Added `job-description`, `photo`, `video`, and `conversation` source artifact kinds, plus metric visibility.
- Added `location.renderAs` and `person.workAuthorization[].renderAs` so files can preserve resume-ready display strings alongside structured values.
- Added explicit `visibility` to contact objects so generic tools can filter contact methods without inferring privacy from field names.
- Added explicit `visibility` to location objects and the top-level `voice` object.
- Added `v0.3/schema.json` as a version-pinned schema copy.

### Changed

- Aligned `schema-core.json` with the full schema as a strict minimal subset rather than a starter dialect.
- Updated examples, prompts, reference scripts, and generated docs for the current schema shape.
- Removed the experimental Next.js reference editor to reduce dependency and maintenance surface; the reference path is now validator, importer, curator, exporters, local LLM example, and minimal CLI helper.
- Reference importer, curator, validator, and local LLM scripts now read the current schema version from `spec/schema.json` where practical instead of hard-coding release strings.
- Added `spec/usage-patterns.md` and updated the guide, README, prompts, starter/core schema, and examples to clarify that a candidate-owned master is one important OCF use case, not the only possible OCF file role. The top-level `person` is the subject of the OCF; the controller of the file and editors of individual items may be different.
- Added optional `achievement.attribution` to capture the subject's role in an outcome (`owned`, `led`, `co-led`, `drove`, `contributed-to`, `supported`, `advised`, `observed`, `other`) plus optional budget/headcount/upward-reporting context.
- Reframed reflections as a private review and conversation layer, with interview prep as one use case rather than the whole concept.
- Moved active LLM and coaching prompts from `spec/` to top-level `prompts/` paths (`prompts/authoring.md`, `prompts/curation.md`, `prompts/coaching.md`, `prompts/llm-operating.md`, and `prompts/interview-prep-questions.md`). The old `spec/*` prompt paths remain as compatibility stubs.

## [0.2.0] — 2026-05-24

### Added

- Added optional `meta.fileRole` to distinguish candidate-owned master files, candidate-curated files, imported starter files, third-party working files, export-ready files, and other OCF workflow contexts.
- Added `spec/usage-patterns.md` and updated the guide, README, prompts, starter/core schema, and examples to clarify that a candidate-owned master is one important OCF use case, not the only possible OCF file role. The top-level `person` is the subject of the OCF; the controller of the file and editors of individual items may be different.
- Added optional `achievement.attribution` to capture the subject's role in an outcome (`owned`, `led`, `drove`, `contributed-to`, `supported`, `advised`, `observed`, `other`) plus optional budget, headcount, and upward-reporting context.

### Changed

- Reframed reflections as a private review and conversation layer, with interview preparation as one use case rather than the whole concept.

## [0.1.0] — Initial release

The foundational version of OCF. Sets the shape of the format, the surrounding tooling categories (curators, renderers, exporters, importers), and the conversational use case.

### Schema (`spec/schema.json`)

- Top-level structure: `meta`, `person`, `skills`, `competencies`, `organizations`, `experience` (experience entries → positions → achievements), `education`, `certifications`, `governance`, `teaching`, `speaking`, `memberships`, `service`, `patents`, `publications`, `awards`, `languages`, `references`, `interests`.
- **Visibility model** — every item carries `visibility` (`public` / `shared` / `private`), with sensible defaults per item type.
- **Targeting model** — `importance` (integer, no fixed scale) and `audiences` (freeform string array) drive derivation-time filtering.
- **Achievement depth** — `statement`, `shortStatement`, `longform`, structured `metrics`, `skills`, `links`, with `kind` enumerating accomplishment / responsibility / project / recognition / other.
- **Narrative variants** — audience-specific alternate bullet wording can be preserved on achievements without replacing canonical facts.
- **Title variants** — positions may carry defensible alternate display titles, but each variant requires a basis because changing a title can misrepresent scope or authority.
- **Source artifacts** — old resumes, LinkedIn exports, pasted chat text, and similar inputs can be recorded in `sourceArtifacts` and referenced from provenance.
- **Review lifecycle reserved** — schema comments reserve space for a future `reviewStatus` on imported or AI-mined material without committing to an enum in v0.1.
- **Reflections layer** — open-ended Topgrading-style answers on positions and experience entries. Defaults to private. Parallel to achievements rather than competing with them.
- **Provenance** — open-shape provenance object on items, carrying any metadata a tool wants to record, with recommended boring keys (`source`, `tool`, `date`, `sourceArtifactId`, `confidence`, `sessionTopic`, `operation`, `note`) for interoperability.
- **Facts vs display** — canonical fields store defensible facts, variants preserve audience-specific wording, derivations select/filter, and renderers/exporters handle presentation or schema mapping.
- **Vendor extensions** — namespaced extension surface (keyed by vendor domain name) at file root and on key items.
- **Credential interop** — structured issuer with optional DID for VC interop; `$comment` placeholder for a future structured verification field.
- **Skill taxonomies** — optional array of external taxonomy references (ESCO, O*NET, SFIA, Lightcast) per skill.
- **Position-level extras** — `teamSize` and `directReports` as common Topgrading-style facts.
- **AI-conversation fields** — `goals`, `cautions`, `openQuestions`, `voice`, `aiInstructions` at file level. All optional; all default-private where applicable; all marked with `$comment` indicating v0.1 placeholder status.
- **Strict core objects** — structured OCF objects reject unknown properties so typos fail validation. Open-ended metadata still belongs in `provenance` or vendor-namespaced `extensions`.
- **Privacy guardrails** — OCF is PII by nature, but government identity numbers and account secrets are explicitly out of scope.

### Spec documents

- `spec/guide.html` — full prose specification.
- `spec/llm-prompt.md` — recommended LLM instruction set for tools that consume OCF conversationally.
- `spec/interview-prep-questions.md` — canonical Topgrading-style question set with recommended reflection `kind` strings.
- `spec/examples/sample-resume.ocf.json` — fictional but richly-built example demonstrating most spec features, including the conversational-mining pattern, the "stays in master, typically curated out" pattern, and populated AI-conversation fields.
- `spec/examples/README.md` — describes each example.
- The guide and README include practical prompts for using OCF today with a general LLM before dedicated OCF apps or MCP servers exist.
- The recommended LLM prompt now tells tools to offer save/store/git-commit checkpoints after major steps so accepted work does not remain only in the chat transcript.
- The guide and README strongly encourage users to version the master OCF with git or another versioning system of their choice.
- Added a guide caveats section covering validation limits, deliberate archival of sent derived files, source artifact sensitivity, coach-specific derivatives, deletion versus curation, tool trust levels, review checkpoints, and dated filename recommendations for downstream tools.
- Added adoption guidance for minimum useful OCF files, forward-safe tool behavior, round-trip preservation by master-editing tools, provisional confidence for imported facts, accessibility expectations for rendered outputs, and future name/language variant expansion.
- Added user-facing feedback paths, including a use-case suggestion issue template and LLM guidance to direct non-developers to the suggestion form or Discussions.

### Reference implementations

- `reference/validator/` — Node-based JSON Schema validator. Run from repo root: `node reference/validator/validate.js`.
- `reference/editor/`, `reference/curators/`, `reference/renderers/`, `reference/exporters/`, `reference/importers/` — directories reserved for reference implementations of each tool category.

### Project infrastructure

- `LICENSING.md`, `LICENSE-spec` (CC-BY 4.0), `LICENSE-code` (MIT) — dual-license setup.
- `CONTRIBUTING.md` — the contribution process.
- `CHANGELOG.md` — this file.
- `.github/` issue and PR templates.

### Known gaps and explicit non-goals

The spec deliberately does not specify how content is elicited, how it is rendered, or how it is scored against opportunities. See the Non-Goals section of `spec/guide.html`. A future `verification` field on certifications is anticipated when the credential-VC ecosystem stabilizes; see the `$comment` on the certification definition in `spec/schema.json`.
