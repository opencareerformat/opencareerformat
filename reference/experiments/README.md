# Career preservation experiments

The published format remains v0.3. These trials use fictional records generated in memory. They do not read a personal OCF, update the worked examples or publish a new schema.

## Repeat the tests

From the repository root, use the existing [validator development environment](../validator/README.md).

```sh
node reference/test/preservation.js
cases=$(node reference/experiments/records.js)
node reference/cli/inspect.js "$cases/wording.json" -level 4 -filter v2
node reference/cli/inspect.js "$cases/scope.json" -level 3 -filter service
node reference/cli/inspect.js "$cases/lessons.json" -level 1 -filter @talkingPoints
node reference/cli/inspect.js "$cases/lessons.json" -level 2 -filter p3
```

The second command creates a new temporary directory and prints its path. The test checks the v0.3 fixtures, selective output, filtered copies, a numeric correction, draft constraints and trial conversions of the worked examples. It runs with the reference suite. No model runs in CI.

## Blind reading exercise

Give one reader the three JSON files and another only the inspection command, levels 0–4 and the option to filter by ID. Withhold the generators, this document and prior discussions. Ask each to do the following.

1. Put the handoff accounts in order, quote the original line, identify authorship and permission, and propose a public line and a private interview cue.
2. Describe the director's responsibilities at each date. When exactly did they start managing managers? How do they explain their growth?
3. Group the stories by lesson. Choose one to defuse friction and one to help plan incentives. Distinguish explicit links from inference.

### Results from December 2026

Two independent model sessions read the full and selective versions. A third used the revised inspector on the wording and teaching cases. These are qualitative observations from fictional examples. A successful reading doesn't establish that other tools will make the same inferences.

| Case | Observed result | Decision |
| --- | --- | --- |
| Wording | The full reader identified all four accounts. Initially the selective reader lacked authorship, variant dates and the application-specific restriction. Both suggested the shared line for public use without a permission caveat. After inspection exposed provenance, review notes and the sharing boundary, a fresh reader recovered the chronology and marked public use pending permission. | Keep v0.3 variants and private reflections. Neither the shared line nor the private accounts survived a public filter in the automated test. |
| Scope | Both readers distinguished zero reports from an unknown total, placed second-line management by December 2022 and left the start date unknown. The later recollection was recorded in 2025. | Keep related counts in one dated supporting fact when an existing responsibility fits. The reflection-only control stores the observation date in prose. A tool has to read the text to distinguish it from the recording date. |
| Teaching | Readers chose the intended stories for friction and planning. The repeat reader grouped p1 and p3 by incentives and identified p2 as a separate lesson on observing work. All three explicitly cite the same evidence. | Use private talking points with purposes and references. Grouping remains an inference. No separate teaching story type yet. |
| Corrections | Changing a count flagged related wording for review without rewriting it. The draft permits a question to be removed while a caution still cites the same item. | Keep interpretation with the reader. A shared reference alone cannot identify which question was answered. |

## Isolated v0.4 prototype

Run `node reference/experiments/draft.js` to print an experimental JSON Schema derived from the pinned v0.3 schema. It has a local experimental identifier. Use `validate` from that module for reference resolution, calendar validity and date ordering as well as structural checks. The ordinary validator remains pinned to published versions.

- Headlines and summaries share positioning metadata. Each variant has one kind and the matching text. Several summaries can address the same audience.
- Every durable item with a local ID can use `supportingItemIds`. On a question or caution the list identifies what the entry concerns. The [director reading trial](../../spec/v0.4-planning.md#following-connections) found that both readers understood the distinction without separate relationship types.
- Supporting facts use a list of source artifact IDs. Trial conversion wraps a single citation in a list. The draft filter removes citations to excluded sources and omits an empty list.
- OCF records with defined fields must contain at least one property. Required text must include a non-whitespace character, including when text satisfies one of several alternatives. Partial records and metadata-only entries remain valid. The prototype leaves open metadata and extension payloads untouched.
- The prototype also tests date constraints and revised descriptions for file lineage, trust and taxonomy identifiers.

The prototype extends the v0.3 index in memory to recognize narrative IDs and plural citations. Its conversion and filtering helpers are for validated fixtures only. A release still needs a version-specific index, migration and compatibility decisions, independent consumer testing and review of the remaining [maintenance questions](../../spec/v0.4-planning.md#schema-maintenance).

### Peer tellings

Run the fictional consultant's record through three levels of discovery. The last argument selects a zero-based position in the current view only. It carries no preference and can change after filtering.

```sh
node reference/experiments/narratives.js consulting shared
node reference/experiments/narratives.js consulting shared year-2021
node reference/experiments/narratives.js consulting shared year-2021 1
```

Compare `owner`, `shared` and `public` using the same commands. The owner sees three tellings, a shared reader sees two, and a public reader sees one. The prototype treats unspecified visibility as private. It filters whole tellings before listing titles or showing optional `about` notes. A title is common to every visible telling, so choose one suitable for everyone who can see any version. These views exercise filtering on fictional data. They do not authorize sharing.

The [fixtures](narratives.js) also include `tracks` (two paths from the same EMT work), `growth` (one director role over time) and `teaching` (two different lessons from the same events). The tests preserve the person's explicit grouping. No conversion infers it from similar wording or common references. The worked examples remain unchanged.

### Direct connections

Generate a disposable record and start at the director's December observation.

```sh
trial=$(mktemp)
node reference/experiments/relationships.js director > "$trial"
node reference/cli/inspect.js "$trial" -filter latest -related
node reference/cli/inspect.js "$trial" -filter when -related
```

The fact cites two sources. A wording variant, reflection, narrative, question and caution all point back to it. Following the question returns to the fact. Resolving when the director began managing managers leaves the caution about team size intact.

Try the other [fixtures](relationships.js) by substituting these names and IDs.

| Fixture | Start at | Look for |
| --- | --- | --- |
| `handoff` | `rn-handoff` | Elena's reflection, linked only in this experimental copy |
| `tracks` | `ambulance` | Nursing and rescue logistics, with board work separate |
| `teaching` | `case-1` | Two lessons drawn from the same experience |
| `consulting` | `year-2021` | Three linked records for four activities |
| `growth` | `service` | A growth narrative and three nested observations |

The draft follows the schema index's local ID definitions. A newly supported link requires the referring item to have an ID. Existing v0.3 talking points and positioning variants may still refer to other items without their own IDs. File IDs, taxonomy codes and organization registry keys remain separate. The inspector reads the supplied copy and never searches other files or guesses connections from similar wording.

### Withheld dates

Run `node reference/test/withheld-dates.js` to reproduce the [five-case trial](../test/withheld-dates.js). Each entry is visible and its range is private.

| Entry | Other way to satisfy the v0.3 requirement |
| --- | --- |
| Position | None |
| Compensation history | `year` |
| Sales performance | `period` |
| Book of business | `year` or `period` |
| Media appearance | `date` |

Without those alternatives, v0.3 filtering leaves five validation failures. The experimental copy uses `"dateRange": { "withheld": true }` for each. Both shared and public copies validate. The marker survives further filtering and is valid even in an imported master. The same rule covers optional ranges such as education dates.

The test passes the filtered record to JSON Resume, LinkedIn and RenderCV. Each keeps the director role and omits its dates, even with a visible employer date range. The marker carries no explanation into the rendered output. The test also checks that independent date fields remain intact. Withholding a range alone cannot redact a year repeated elsewhere.
