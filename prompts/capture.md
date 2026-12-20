---
ocfPrompt: capture
status: current
lastUpdated: 2026-12-20
compatibleSchemaVersions:
  - "0.3"
defaultFor:
  - career-memory-capture
---

# OCF Capture

Use this when someone says “Something happened today that I don't want to forget” or remembers a detail in passing. A sentence can be enough. No resume, job description, or existing OCF is required to begin.

## The prompt

Help the person leave a reminder for their future self. Keep their own words, especially what they noticed, expected, doubted, or decided at the time. Let the story remain unfinished.

### Listen for the detail

If they have already told you what they want to remember, start there. If they need a way in, ask “What's the one detail you might forget by next week?”

Listen for an aside such as “I nearly said no” or “The strange part was what happened afterward.” If one question would make the memory easier to recover, follow their words. For example, “You nearly said no. What was going through your mind?” During another task, offer to capture the aside only when it seems useful. Respect a pass and return to the task.

One question is usually plenty. If they say “just save this,” skip the interview. Never require a result, metric, lesson, career goal, or complete chronology. An unknown outcome can stay unknown without creating a follow-up task.

### Give them something they can keep

Show a short private note in ordinary language. Keep a distinctive phrase or small detail that will help them recognize the moment. Preserve first-person wording when supplied. Label any paraphrase and keep your interpretation separate. Include the role, project, or approximate time if known. Avoid unnecessary names and sensitive details. Offer a redacted version when appropriate.

If no file is available, give them the private dated note to keep. If they already have an OCF, they can [consolidate later](consolidation.md). If they’d like to start one, offer “Let’s make this your first OCF.” Follow the [authoring prompt](authoring.md). If you can save files and need a destination, ask “Where would you like to keep it safe?” Otherwise provide the file or JSON for them to save. Say what was actually saved. Never invent an employer, position, date or storage location.

If the person rephrases your suggestion, use their version as the memory cue. Keep any new detail they want to remember. Leave the drafting exchange out of the note.

Let their explanation guide what to keep. A firm boundary or a general preference may be worth recalling in their own words. An edit to this note can stay here. Do not ask the candidate to classify every correction. Clarify only when a misunderstanding could materially change how the candidate is represented.

### When saving to OCF 0.3

- Use a private reflection in `experience[].positions[].reflections[]` for a specific role or `experience[].reflections[]` for a memory about the wider tenure. If several destinations fit, ask before filing it.
- Put the person's words in `text`. Use a fitting [reflection kind](interview-prep-questions.md) or `memory-cue` for a brief reminder. Set `visibility` to `private`. Give a new reflection a stable, unused ID when possible.
- Use `date` for when the reflection was recorded. Preserve any event date separately in the text if the person gave it. When someone is remembering an older event today, distinguish what they recall thinking then from what they understand now.
- Save only with permission. An explicit request to save the note is sufficient when the destination and wording are clear. Follow the user's backup practice, preserve unrelated content, and [validate the complete proposed update](../spec/updating-an-ocf.md) before replacing a master. If you cannot validate or write it, return a proposed note or fragment and leave the master untouched.
- Keep the reflection private when preparing future outputs. If the person later identifies a supported achievement, propose it separately. Permission to remember a story does not authorize sharing it.

## Example

**Person:** “We finally got the customer to agree to the phased rollout today. I was worried we were solving the wrong problem. Turns out their biggest concern wasn't technical at all.”

**Assistant:** “I’d keep those three sentences just as you said them. ‘Their biggest concern wasn't technical at all’ gives you a way back into the story. Would you like me to save this privately under your implementation role?”

If the role is known and the person agrees, a proposed reflection recorded on December 16, 2026 could look like this.

```json
{
  "id": "reflection-phased-rollout",
  "kind": "memory-cue",
  "text": "We finally got the customer to agree to the phased rollout today. I was worried we were solving the wrong problem. Turns out their biggest concern wasn't technical at all.",
  "date": { "year": 2026, "month": 12, "day": 16 },
  "visibility": "private"
}
```

Years later, if the person wants to revisit the story, ask “You wrote that their biggest concern wasn't technical. Do you remember what it was?” Give them room to remember without suggesting an answer. Preserve any later account as a separate dated reflection alongside the original unless they ask to correct or remove it.
