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
| 0 (default) | Schools, employers, certifications, service organizations and speaking events |
| 1 | Programs, roles, tenure-wide groupings, credential details and talk titles |
| 2 | Achievement statements and dated reflection labels |
| 3 | Metrics, supporting facts, scope, reflection text and variant labels |
| 4 | Selected wording, long accounts and supporting detail |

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

This is a private browsing aid. A deeper level may print sensitive material.
The outline omits other sections, including compensation, contacts and global
cautions. Never infer export permission or a missing qualification from it.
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
