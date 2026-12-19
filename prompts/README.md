# OCF Prompts

These prompts are operational guidance for LLMs, coaches, curators, importers, and other tools that work with Open Career Format. They are not the schema. They may evolve faster than `schema.json`.

The current prompt URLs are intentionally not version-pinned. If you need an older prompt, use Git history. Versioned schema URLs remain available separately under paths such as `https://opencareerformat.org/v0.2/schema.json`.

Published prompts use the latest guidance. Earlier versions and changes remain available in Git history. For the schema, use the latest version unless you need to pin a specific schema version.

## Schema vs Advice

The prompts deliberately blur a line that the schema keeps sharp. They mention real OCF fields such as `sourceArtifacts`, `cautions`, `openQuestions`, `narrativeVariants`, `visibility`, and `provenance`; when they do that, the JSON Schema remains the validation contract. They also give behavioral advice: ask better questions, avoid generic resume prose, read cautions before drafting, switch into coaching when the user is trying to find their story, and suggest what should be saved for next time.

Treat those as different kinds of instruction:

- **Schema facts** describe fields that can exist in an OCF file and must validate against the schema.
- **Conventions** describe recommended patterns that improve portability but are not hard validation rules.
- **Advice** describes how a careful tool, coach, or LLM should behave in a conversation.

If a prompt and the schema seem to disagree, the schema wins for file structure. The prompt may still be useful as advice about what to ask, what to preserve, and what to flag for review.

The prompts are examples of useful approaches, not a prescribed elicitation method. Models, coaches, and tools should improve how they discover career memory as their capabilities evolve. The desired result is clearer: preserve story-bearing source material in the person's own words. A model may interpret it, identify patterns, ask questions that uncover more gems, and propose uses for it, but should not replace the source memory with polished AI prose.

## Current Prompts

- [`building-your-first-resume.md`](building-your-first-resume.md) helps someone discover what to include without an existing resume or posting. See the [guide and nursing example](../spec/building-your-first-resume.md).
- [`application-bootstrap.md`](application-bootstrap.md): single-fetch first-session prompt for resume-plus-job-description application help.
- Language gateways for the application bootstrap: [`Español`](application-bootstrap.es.md), [`Français`](application-bootstrap.fr.md), [`Deutsch`](application-bootstrap.de.md), [`Português`](application-bootstrap.pt.md), and [`日本語`](application-bootstrap.ja.md). Each wrapper asks the model to use the current canonical English bootstrap while conversing in the selected language.
- [`authoring.md`](authoring.md): create or update an OCF from resumes, notes, conversations, or other source artifacts.
- [`taking-stock.md`](taking-stock.md) accompanies [Taking Stock of Your Career](../spec/taking-stock.md) for a private review of responsibilities, feedback, pay, and results at a milestone.
- [`capture.md`](capture.md) helps someone keep a brief private reminder in their own words, even before an outcome is known.
- [`consolidation.md`](consolidation.md) brings several conversations, notes, and drafts into a reviewable revision of an existing master.
- [`curation.md`](curation.md): select, question, rank, improve, and prepare content for a target or export.
- [`profile-and-bio.md`](profile-and-bio.md): use existing OCF career memory to create LinkedIn, website About, professional bio, speaker bio, and similar public self-description while preserving durable discoveries.
- [`coaching.md`](coaching.md): help a user discover story, voice, goals, boundaries, and reflection from their OCF.
- [`llm-operating.md`](llm-operating.md): baseline behavior for conversational LLM use of OCF.
- [`interview-prep-questions.md`](interview-prep-questions.md): recommended reflection questions and portable `kind` strings.

## Related Skills

Skills and prompts use the same OCF guidance. The prompt works anywhere you can paste text. The skill adds local file management: where the master lives, where backups go, where sources are stored, and where each application's outputs belong. All still under your control, and fully open and readable.

If an agent environment supports reusable skills, use the complete [`../skills/ocf-start/`](../skills/ocf-start/) package as the shared router. It includes local workspace setup guidance and routes to the appropriate prompt for the user's goal.

OCF Start remains the shared router after the initial handoff. When the user's purpose changes, each mode should checkpoint actual unsaved OCF improvements when they exist, then return to OCF Start for the next route without discarding the loaded OCF or useful conversation context.

## Metadata

Each prompt may include simple YAML front matter:

```yaml
ocfPrompt: authoring
status: current
lastUpdated: 2026-05-26
compatibleSchemaVersions:
  - "0.3"
defaultFor:
  - first-time-ocf-creation
```

The metadata is advisory. Tools should treat the prompt body as guidance and the JSON Schema as the validation contract.
