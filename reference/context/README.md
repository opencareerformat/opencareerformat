# OCF Context Reference

`ocf-context.js` is a dependency-free reference for selectively loading a large
OCF master into an LLM conversation. It demonstrates four operations:

1. create a local, human-readable context profile;
2. build a disposable context view while recording exactly what was withheld;
3. retrieve one complete item from the master by stable ID when the task needs it;
4. browse selected records at five levels of detail with `focus`.

It does not shard or modify the master. Only `build` returns an `ocf` property. Treat every view as private, partial context. Never save one over the source master.

## Create A Profile

Print the default `career-summary` profile:

```bash
node reference/context/ocf-context.js init
```

Or create a local editable copy. The command refuses to overwrite an existing
file:

```bash
node reference/context/ocf-context.js init ocf-context.json
```

The example [`career-summary.profile.json`](career-summary.profile.json)
withholds achievement and variant `longform`, compensation sections, reflection
text, and verbose source-artifact content. It retains the surrounding item,
including its stable ID when one exists.

## Build A Context View

```bash
node reference/context/ocf-context.js build \
  spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json \
  reference/context/career-summary.profile.json \
  /tmp/maria.context.json
```

Omit the profile argument to use the built-in `career-summary` profile, or omit
both optional arguments to print the view to stdout.

The `context.omitted` array records each withheld JSON path and its item ID,
kind, or label when available. The envelope also records the source master's
schema version, `meta.id`, version, and freshness marker. This makes **not
loaded** observable; it does not imply that the omitted content does not exist.
Generated views and retrieved items use compact JSON because their purpose is
to conserve model context. The local profile remains pretty-printed for people.

Context reduction is not privacy filtering. The view can still contain private
career data. Decide where the model runs and apply visibility filtering or
curation separately when needed.

## Retrieve A Full Item

When the model needs a withheld story, retrieve it from the complete master:

```bash
node reference/context/ocf-context.js get \
  spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json \
  meridian-health-systems-director-of-cybersecurity-never-on-resume-story-reflection
```

The command fails if the ID is absent or not unique. It does not provide
cross-person lookup and does not treat IDs as global identifiers.

These scripts are intentionally small and opinionated enough to test the
context-profile idea. The profile shape is reference-tool configuration, not
part of the OCF schema or a promised interchange standard. See [Selective
Context Without Splitting the Master](../../spec/context-profiles.md) for the
design rationale and the limits of the first conservative profile.

## Browse a role without loading every story

Use a trusted local environment and a validated v0.3 master. Read the task first.
Choose the evidence yourself or let the model choose. The CLI performs no job
matching, ranking, or automatic network calls. Skip levels when you know the ID.

| Level | Select | Returned |
| --- | --- | --- |
| 0 | No selector | Employers, positions, dates, skills and an index of voice and positioning material |
| 1 | Employer or position | Summary, scope and counts of available entries |
| 2 | Employer or position | Its immediate children, including achievement statements, metrics, attribution, variant labels and dated reflection descriptors |
| 3 | Achievement, tenure-wide achievement, reflection or source | Selected evidence, including private text when present, without sibling stories, variant bodies or raw source attachments |
| 4 | Narrative, title or positioning variant, talking point or `/voice` | The chosen expression with parent context where available |

From the repository root, try these independent requests against [Maria’s follow-up](../../spec/examples/maria-reyes/conversation.md#two-fridays-one-year-apart).

```bash
master=spec/examples/maria-reyes/maria-reyes-revision-8.ocf.json
node reference/context/ocf-context.js focus "$master" 0
node reference/context/ocf-context.js focus "$master" 1 /experience/0/positions/0
node reference/context/ocf-context.js focus "$master" 2 /experience/0/positions/0
node reference/context/ocf-context.js focus "$master" 3 mhs-friday-2027 mhs-friday-2028
node reference/context/ocf-context.js focus "$master" 4 mhs-ransomware-healthcare-security
```

Each request prints one compact JSON envelope to stdout. Select one or more
records by unique local ID or by a returned `pointer` beginning with `/`.
Pointers apply only to that exact input. Rediscover them after any change.
The tool rejects unsupported paths and ambiguous IDs. It never creates IDs.

Every level includes cautions, open questions and available review and visibility
information for the selected records and their ancestors. Defaults still apply
when a field is absent. Private information can appear even at level 0.
Unlisted content is unloaded. Check other sections such as credentials, goals
and instructions separately when relevant. Use `get` for a full identified
item and the complete master for final review. See the [two job examples](../../spec/context-profiles.md#two-questions-for-the-same-record).
