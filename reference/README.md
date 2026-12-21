# Reference Tools

This directory contains small proof-of-concept tools around OCF:

- `importers/` create draft OCF files from source artifacts.
- `curators/` create curated or export-ready OCF working sets for a target context.
- `exporters/` translate export-ready OCF files into neighboring formats or paste bundles.
- `renderers/` invoke optional local presentation engines after an export handoff has been reviewed.
- `validator/` validates OCF JSON against `spec/schema.json`.
- [`cli/`](cli/README.md) prints a career outline by level and item ID, summarizes files, runs advisory lint checks, delegates validation and filters private items.
- [Preservation experiments](experiments/README.md) exercise fictional v0.3 records and an isolated v0.4 draft.
- [`context/`](context/README.md) builds disposable views, retrieves full items by stable ID and browses selected records at five levels of detail.
- `ollama/` demonstrates a local-only LLM workflow using Ollama.
- `schema-index.json` is a generated, version-specific lookup used by reference visibility filtering and semantic checks.
- `lib/visibility.js` demonstrates schema-aware visibility resolution and filtering.

These tools are examples. They demonstrate the data flow, not a production hiring product.

The validator is different from the other reference scripts: it checks OCF files against the full current JSON Schema, verifies local referential integrity, and prints the schema version it loaded. Its first CI use is expected to be validating the repository's example OCF files against the current schema whenever the repo changes. The importer, curator, and exporters are intentionally partial examples and should not be mistaken for full schema coverage.

The importer and curator are deliberately deterministic and shallow so the pipeline can run without API keys, network access, or model behavior. They could be substantially improved by using an LLM for extraction, follow-up questions, conflict detection, audience-specific wording, and job-description matching. That would improve the tool, not change the OCF schema.

OCF is tool- and model-neutral. The Ollama example is included because local LLMs are one practical way to reduce oversharing with hosted services while still using OCF prompts and structured career memory. It is an example workflow, not a requirement or endorsement of one model provider.

For periodic consolidation, [compare a proposed revision or check a fragment](validator/README.md) locally. Both commands are read-only and use the existing validator dependencies.

> **Where OCF defines deterministic behavior that multiple implementations must reproduce consistently, provide a portable reference implementation that consumers can use independently of the OCF repository.**

The [portable validator and comparison modules](validator/README.md) run in Node without installed packages. Consumers can use the semantic checks alone or supply a matching document validator and schema index to the comparison engine.

## Generated Schema Index

`reference/schema-index.json` is a generated, version-specific implementer aid. It contains no candidate data. It records schema paths and defaults needed by reference behavior, including path-sensitive visibility defaults, visibility-free structural paths, and ID/reference information used for semantic checks.

The index is generated from the current schema and `spec/semantic-integrity.json`; it is not an independent OCF specification. Consumers should pin it with the matching schema version or perform equivalent traversal themselves. If it conflicts with the schema, the schema wins.

`reference/lib/visibility.js` demonstrates how to resolve omitted visibility, retain only index-recognized structural paths, filter a document, remove references to excluded items, and omit organization registry data, references and historical domains from shared and public copies. It excludes opaque extension namespaces without explicit valid visibility. It omits source-file `meta` by default because derived output needs fresh metadata; trusted internal callers that are not producing a derived artifact may request `preserveMetadata` explicitly.

## Reference Tool Maturity

These tools are intentionally bare bones. They prove the concept and make the data flow inspectable; they are not complete applications.

| Tool | Current maturity | What it demonstrates | Known limits |
|---|---|---|---|
| `validator/` | Full-schema structure check | Validates OCF JSON against the full current schema and checks local IDs and references. | Checks file integrity only; does not judge whether claims are true, well-curated, or appropriate to export. |
| `cli/ocf.py` | Minimal proof of concept | Prints key fields, delegates validation to the reference validator, and emits a schema-aware private-filtered JSON document with fresh derived metadata. | Not a full editor; private filtering is not anonymization, does not interpret unknown extension payloads, and does not judge whether remaining content is safe to share. It excludes extension namespaces without explicit valid visibility and reports only the encountered count on stderr so stdout remains valid JSON. |
| `context/ocf-context.js` | Context-loading proof of concept | Builds profile views with omission lists, retrieves a full item by ID, or focuses on selected roles, evidence and wording. | Context reduction is not privacy filtering; the profile format is local reference configuration, not OCF schema. |
| `importers/resume-text-to-ocf.js` | Skeleton proof of concept | Turns a very regular plain-text resume into a current-schema provisional OCF master with provenance and a review question. | Not a robust resume parser; does not handle PDFs, tables, complex layouts, conflict detection, or follow-up questions. |
| `curators/job-description.js` | Skeleton proof of concept | Scores a master OCF against target text, filters visibility, and writes a curated working file; currently smoke-tested against the current examples. | Keyword scoring only; no real judgment, no user interview, no nuanced fit analysis. |
| `curators/review-for-export.js` | Interactive local checkpoint | Asks explicit terminal questions, resolves selection and wording variants, and validates a new export-ready child. | Terminal-oriented and deterministic; it does not generate nuanced follow-up questions or automatically apply factual answers to canonical fields. |
| `exporters/json-resume.js` | Minimal mapper | Converts visible canonical OCF content into JSON Resume shape. | Does not choose among unresolved variants; loses OCF-only concepts such as cautions, open questions, provenance detail, and private memory. |
| `exporters/linkedin.js` | Minimal paste-bundle mapper | Produces Markdown from public visibility-bearing canonical OCF content, organized around LinkedIn editing areas. | Fields without item-level visibility still depend on curated input; does not choose among unresolved variants or call LinkedIn APIs; users must review and paste manually. |
| `exporters/rendercv.js` | Strict handoff mapper | Refuses unresolved curation state and converts an export-ready OCF into deterministic RenderCV YAML. | Maps common resume sections only; rich OCF-only concepts remain outside the rendered artifact. |
| `renderers/rendercv.js` | Local execution wrapper | Invokes an already-installed RenderCV CLI with explicit local output paths and format/theme options. | Does not install or bundle RenderCV; visual output still requires human review. |
| `ollama/ocf-local-llm.js` | Local LLM proof of concept | Sends OCF prompts, schema-core, and user-provided files to a local Ollama model; can write either a transcript or a provisional-master JSON draft. | Requires local Ollama and a model; model-authored JSON still needs validator checks and human review. |

## End-to-End Demo

Import a plain-text resume into a provisional current-schema OCF master:

```bash
node reference/importers/resume-text-to-ocf.js spec/examples/maria-reyes/source-resume.txt /tmp/sample.imported.ocf.json
node reference/validator/validate.js /tmp/sample.imported.ocf.json
```

Curate the richer fictional sample OCF for a healthcare cybersecurity director job:

```bash
node reference/curators/job-description.js spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json spec/examples/maria-reyes/healthcare-job-description.txt /tmp/sample.candidate-curated.ocf.json
node reference/validator/validate.js /tmp/sample.candidate-curated.ocf.json
```

Review that working set through local questions and create an export-ready child:

```bash
node reference/curators/review-for-export.js /tmp/sample.candidate-curated.ocf.json /tmp/sample.export-ready.ocf.json
node reference/validator/validate.js /tmp/sample.export-ready.ocf.json
```

Export the reviewed OCF:

```bash
node reference/exporters/json-resume.js /tmp/sample.export-ready.ocf.json /tmp/sample.resume.json
node reference/exporters/linkedin.js /tmp/sample.export-ready.ocf.json /tmp/sample-linkedin.md
```

Export the fictional reviewed RenderCV handoff and, if RenderCV is already installed, render it locally:

```bash
node reference/exporters/rendercv.js reference/exporters/examples/maria-reyes-healthcare-ciso.export-ready.ocf.json /tmp/maria-reyes.rendercv.yaml
node reference/renderers/rendercv.js /tmp/maria-reyes.rendercv.yaml /tmp/maria-reyes-rendered --theme harvard --formats pdf,html,png
```

Run a local LLM intake pass with Ollama:

```bash
node reference/ollama/ocf-local-llm.js --mode authoring --model llama3.1:8b --resume spec/examples/maria-reyes/source-resume.txt --job spec/examples/maria-reyes/healthcare-job-description.txt --out /tmp/ocf-local-authoring-response.md
```

Use the bundled sample resume to ask Ollama for a validator-ready provisional master:

```bash
node reference/ollama/ocf-local-llm.js --mode authoring --output provisional-master --model qwen2.5:14b --sample-resume --out /tmp/ocf-local-sample.imported.ocf.json
node reference/validator/validate.js /tmp/ocf-local-sample.imported.ocf.json
```

The importer intentionally creates only a skeleton. The curator intentionally creates only a partial curated OCF. The point is to prove the pipeline: source artifact -> provisional master -> curated working file -> downstream export.
