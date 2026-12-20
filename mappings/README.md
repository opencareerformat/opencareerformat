# OCF Mappings

This directory documents how Open Career Format maps to and from neighboring career-data formats and systems.

These files are prose specifications, not code. They describe expected behavior for importers and exporters so independent tools can make similar decisions without sharing an implementation.

## Available Mappings

| Mapping | Direction | Purpose |
|---|---|---|
| [JSON Resume](json-resume.md) | OCF export-ready file -> JSON Resume | Export a resume-shaped OCF into the established JSON Resume ecosystem. |
| [LER-RS](ler-rs.md) | OCF export-ready file + credential evidence -> LER-RS | Bridge OCF career narrative into learning and employment record infrastructure. |
| [Schema.org](schema-org.md) | OCF export-ready file -> Schema.org JSON-LD | Publish public profile data in search-friendly structured data. |
| [LinkedIn](linkedin.md) | OCF export-ready file -> LinkedIn paste/update bundle | Help users review differences and update LinkedIn. |
| [RenderCV](rendercv.md) | OCF export-ready file -> RenderCV YAML -> rendered files | Hand approved resume content to a local, specialized typography and rendering engine. |
| [vCard](vcard.md) | OCF export-ready file -> vCard | Export contact/profile information for address books and lightweight profile exchange. |
| [Career-Ops file mapping](career-ops.md) | OCF curated/export-ready file <-> Career-Ops User Layer files | Field-level mapping notes for creating Career-Ops files from OCF and reviewing possible updates back into OCF. |
| [OCF and Career-Ops integration](career-ops-integration.md) | Integration overview | Explain the project boundary, simple export skill, Maria example, and deeper curator/exporter possibilities. |

## Occupational alignments

Research question for exporters and matching tools. Can one position be mapped to several occupations while preserving how the person engaged with each? For example, a compliance professional overseeing a foreign-exchange desk could have deep market knowledge without ever trading. An unqualified match to a trader occupation would misrepresent that experience.

Keep the literal title and any formally assigned `position.occupationalCode` intact. Treat inferred O*NET or ESCO matches as interpretations. When testing a mapping, retain the framework version, code or URI, supporting evidence, reviewer decision and whether the person performed, led, supported or oversaw the work. Keep target-job classifications with the opportunity. Occupation codes do not identify individual skills. No alignment format is standardized here.

## General Principles

- Export from an export-ready OCF file by default, not from the master.
- Preserve the saved master during export. Bring later corrections back for candidate review before updating it.
- Respect `visibility`; do not export `private` items unless the user explicitly chose a private recipient-specific curated or export-ready file.
- Preserve facts separately from display wording. Use canonical fields for factual claims and variants for audience-specific phrasing.
- Include provenance or curation notes when the target format has a reasonable place for them; otherwise keep them in the OCF.
- Do not invent missing facts to satisfy a target schema. Leave fields empty, omit them, or ask an open question.
- The user owns every exported word and should review the output before sending, posting, or importing it elsewhere.
