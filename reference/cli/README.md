# OCF CLI

Minimal command-line helper for inspecting OCF files.

This is intentionally a small Python standard-library script. It is not a full
editor and it does not implement schema validation itself. Validation delegates
to the reference Node/AJV validator.

## Inspect one level at a time

Use a local v0.3 file. Start with the outline, then copy the ID inside
brackets to see the part you want. Every call is read-only and independent.

```bash
master=spec/examples/maria-reyes/maria-reyes-revision-9.ocf.json
node reference/cli/inspect.js "$master" -level 0
node reference/cli/inspect.js "$master" -level 1 -filter army
node reference/cli/inspect.js "$master" -level 2 -filter army-cyber
node reference/cli/inspect.js "$master" -level 3 -filter mhs-ransomware-2024
node reference/cli/inspect.js "$master" -level 4 -filter mhs-ransomware-healthcare-security
```

The Python entry point delegates to the same dependency-free Node script.

```bash
python3 reference/cli/ocf.py inspect "$master" -level 3 -filter mhs-friday-2028
```

| Level | Adds to the outline |
| --- | --- |
| 0 (default) | Schools, employers, certifications, service and governance organizations, speaking events and available sections |
| 1 | Programs, roles (including governance titles and dates), tenure-wide groupings, credential details and talk titles |
| 2 | Achievement statements, dated reflection labels, role summaries, team size, direct reports, tools, governance committees, context and compensation flags |
| 3 | Metrics, supporting facts, scope, individually selected reflection text and variant labels |
| 4 | Selected wording, provenance, review notes, long accounts and supporting detail |

Omitting the filter includes all branches through that depth. A filter keeps
the selected branch and its ancestors. For records without IDs, use local
letters such as `f.a` for the first role under the sixth top-level entry.
Exact IDs take precedence. Letters can change after editing the file.

For short filters run `node reference/cli/inspect.js "$master" --interactive`
and enter these lines. The final `a` is relative to the Army list just printed.

```text
inspect -level 0
inspect -level 1 -filter f
inspect -level 2 -filter a
quit
```

### Find direct connections by ID

```bash
node reference/cli/inspect.js "$master" -filter mhs-soc-buildout -related
node reference/cli/inspect.js "$master" -filter authority-from-demonstrated-work -related
```

Use an exact saved ID. `To` lists the item's explicit references and `From` lists
items that point back to it. `Within` and `Contains` show nesting separately.
An item without an ID appears with its location in this copy. A missing target
may be in the parent file. A link alone says nothing about the truth of a claim.

This private preview follows one step. It can include sensitive material.
Repeat the command with a connected ID to follow another step. Use a separate
`-level` call for details available in the v0.3 outline. The experimental
[relationship trials](../experiments/README.md#direct-connections) also support
`-related` on the isolated v0.4 fixtures.

### Select a section or a single reflection

The outline lists available sections with an `@` prefix. Copy the handle into
`-filter` at level 1 or higher. Handles are local shortcuts, separate from
saved IDs. Only sections with content appear.

| Filter | Contents |
| --- | --- |
| `@overview` | Headline and career summary |
| `@skills` | Skills, proficiency and competency descriptions |
| `@goals` | Role and location preferences, motivations and constraints |
| `@eligibility` | Work authorization and clearance records |
| `@cautions` | Claims to avoid and reasons |
| `@talkingPoints` | Labels or statements and uses, then full wording and evidence links |
| `@sources` | Source labels, kinds and dates, then notes and attribution |
| `@questions` | Open questions and their context |

```bash
node reference/cli/inspect.js "$master" -level 1 -filter @skills
node reference/cli/inspect.js "$master" -level 1 -filter @cautions
node reference/cli/inspect.js "$master" -level 2 -filter @cautions.e
node reference/cli/inspect.js "$master" -level 1 -filter @questions
node reference/cli/inspect.js "$master" -level 2 -filter @questions.b
node reference/cli/inspect.js "$master" -level 3 -filter mhs-friday-2028
```

For sources and talking points, start at level 1 and use a selector such as `@sources.a` or a saved ID at level 2. Supporting facts show their dates and ranges at level 3.

For cautions and questions, level 1 shows the claim or question and any review
status. Choose which details matter. Copy a selector such as `@cautions.e` into
the level 2 filter for the reason or context, review notes and any saved ID.
A known item ID also works. Selectors follow list order and can change across
revisions. Using the whole section at level 2 expands every entry.

Levels control how much of the record is printed, regardless of visibility.
The script reads the entire local file. These views are not an access control.
A “complete at level” hint means that a deeper request for the same branch
will not reveal additional details in this outline.

Broad requests show section names and reflection labels only, even at level 4.
Select a reflection by its ID or letter path at level 3 or higher to read it.
For a target role, check relevant evidence and cautions first. Use `@questions` as a separate lookup for gaps you have already identified.

This is a private browsing aid. Any level may print sensitive material.
The outline omits some sections, including compensation and contacts.
Never infer export permission or a missing qualification from it. A shared item is intended for an appropriate audience. Check permission separately for a public profile. When present, source and review details accompany selected wording and reflections.
For machine-readable views with cautions and open questions use
[focus](../context/README.md#browse-a-role-without-loading-every-story).

## Summary

```bash
python3 reference/cli/ocf.py spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json
```

Prints key file fields, person headline, collection counts, and headline
positioning variants.

## Validate

```bash
python3 reference/cli/ocf.py validate spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json
```

Calls `node reference/validator/validate.js <file>`.

## Filter Private Items

```bash
python3 reference/cli/ocf.py --filter private spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json
```

Prints the whole OCF JSON document to stdout with private objects removed
recursively. It uses the compact schema index generated from `schema.json` and
removes objects explicitly marked private or private by their schema default.
When filtering removes a locally defined item, references to that removed item
are also removed so the output does not retain dangling local pointers. The
runtime filter uses only Node.js built-in modules.

This is a convenience filter, not an anonymizer: organization names, dates, rare
skills, metrics, and combinations of facts can still identify someone.
Unknown extension namespaces are preserved because a generic OCF tool cannot know
their meaning. The filter removes explicit and schema-default private objects, but
it cannot prove that arbitrary extension content is safe to share. The user or an
extension-aware curator remains responsible for deciding whether that content
belongs in a particular output.

## Advisory checks for v0.3

Run `node reference/cli/lint.js FILE` or `python3 reference/cli/ocf.py lint FILE --json`. This local, read-only check uses the pinned v0.3 schema to find dates, blank required text, empty awards and achievements missing IDs. Use the [validator](../validator/README.md) separately for structural and reference errors. Lint cannot establish validity or assess a person's qualifications.

JSON output is an array of `path` (JSON Pointer), `rule`, `severity` and `message`. Findings exit 0, including optional ID maintenance. Input errors exit 1 and invalid usage exits 2. Ranges are flagged only when the earliest possible start follows the latest possible end.
