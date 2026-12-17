# OCF Design Guide

**If you want to see OCF used before reading the format:** start with [Maria Reyes: OCF in Practice](examples/maria-reyes/), then open [Inside Maria's OCF](examples/maria-reyes/inside-the-ocf.md) to see how the conversations become structured JSON.

**If you're a developer or tool builder:** read this guide for OCF's model and boundaries. Then use the [OCF Schema Field Guide](schema-field-guide.md) alongside the full [schema.json](../schema.json) for exact shapes, conventions, and common pitfalls.

## Guide Contents

- [What OCF Is](#what-ocf-is)
- [What OCF Does Not Do](#what-ocf-does-not-do)
- [File Roles and Usage Patterns](#file-roles-and-usage-patterns)
- [How OCF Improves Over Time](#how-ocf-improves-over-time)
- [Privacy, Visibility, and Control](#privacy-visibility-and-control)
- [Caveats and Operating Practices](#caveats-and-operating-practices)
- [Career Data Model](#career-data-model)
- [Reflections](#reflections-the-private-review-and-conversation-layer)
- [Coach/AI Conversation Fields](#fields-for-coach-ai-conversations)
- [Curation and Export](#facts-variants-curation-and-export)
- [Provenance](#provenance)
- [Ecosystem and Extensions](#ecosystem-and-extensions)
- [Examples and Reference Materials](#examples-and-reference-materials)

## What OCF Is

Most career details disappear before you need them. The numbers, stories, decisions, and context that explain your work are scattered across memory, old documents, performance reviews, dashboards, notes, and systems you may not use forever.

> **An OCF is a portable, structured representation of a person's career knowledge at a point in time. The person's knowledge, experiences, and understanding of their career continue to evolve between versions of that file.**

**The candidate is the authority. The OCF is the record they have chosen to preserve.**

You decide what to carry forward. A private master can preserve the context behind a single accomplishment or decades of experience. You can take that record to another tool, review it with a coach, or draw on it for a particular resume.

## Two Ways to Use OCF

Most people will use OCF first as structure for a conversation. They will bring the file to an LLM, coach, advisor, mentor, or trusted reviewer so the conversation has concrete career memory to work from. In that setting, curation and export are not heavyweight software requirements; they are the mental model that tells the conversation what to do. First decide what parts of your career history should be used, reviewed, ranked, filtered, and/or improved. Then export the type of content in the format the person needs.

OCF publishes [prompts](../prompts/README.md) for chat-window use and [skills](../skills/README.md) for people who already use agents that can manage local files. Both use the same schema and OCF guidance; skills add file organization and workflow routing.

The second path is tool integration. The structure of OCF is meant to capture the complexity of a career in ways that a computer can understand and help reformat or improve for different needs. How software will leverage this beyond the reference implementations is outside the scope of the format.

### Full Schema And Core Projection

`schema.json` is the complete OCF schema and validation contract. `schema-core.json` is a generated strict projection for first-pass authoring and context-constrained models: it uses the same field names and shapes while omitting specialized sections. The projection is regenerated from the full schema and checked alongside it by the reference validator and repository tests, so it cannot quietly become a separate dialect. Final OCF files should be validated against the full schema.

## What OCF Does Not Do

OCF is a schema, not a full career app. It does not prescribe one interview flow, one resume style, one scoring model, or one exporter.

But OCF is not just a blank schema either. The project includes bare-bones reference guidance so people, LLMs, and tool builders have a practical starting point: a starter/core authoring shape, an [authoring prompt](../prompts/authoring.md), a [curation prompt](../prompts/curation.md), an [interview-prep question set](../prompts/interview-prep-questions.md), and [examples](examples/).

The boundary is intentional: OCF defines what gets preserved and how it stays portable. Tools decide how to ask questions, curate for a target, score relevance, and export finished files.

More specifically, OCF does not specify how content is elicited, how curation makes every judgment call, how export files are produced, how content is scored and matched against opportunities, or how institutional truth is verified and adjudicated. Those are downstream tool, reviewer, registry, employer, or issuer decisions. The format preserves the claims, evidence context, visibility, provenance, importance, audience tags, variants, cautions, open questions, and review state those tools need.

That boundary leaves room for models, coaches, and tools to get better at elicitation without waiting for the schema to define one correct method. The hoped-for result is richer career memory: context that conventional resumes leave behind, especially stories, explanations, and reflections preserved in the person's own words. Models can interpret that material, identify patterns in it, ask questions that uncover more gems, and propose uses for it without replacing the source memory with polished AI prose.

OCF is not a proof system. OCF defines no verification mechanism today. It stores what the person and tools need to remember, question, curate, and reuse; it does not decide whether every claim is institutionally true. A future, separate mechanism may independently support particular claims. Boards, registries, employers, schools, unions, courts, and credential issuers own their own evidence rules. OCF can point to those systems through source artifacts, provenance, identifiers, and notes, but it should not mirror every registry or pretend to replace them.

This boundary is also about dignity and control. A proof-oriented format would inherit the institutional tiering of whatever evidence systems happen to measure a person. A memory-oriented format lets the subject remain sovereign over their own history: the claims are theirs, the evidence context is honest, and the file can serve careers that institutions never bothered to record.

## File Roles and Usage Patterns

OCF is the file format. The candidate-owned master is the primary use case for now, but the schema is designed to handle other file roles too. The goal is always the same, regardless of who controls the file: act as a common substrate for explaining a person's career over time, with nuance and history. That need can show up in provisional imports, candidate-curated working files, export-ready handoffs, and third-party working files created by recruiters, coaches, employers, agencies, or tools. The file's `meta.fileRole` should make the workflow context explicit. The top-level `person` is always the **subject** of the OCF: the person whose career is described. The controller of the file and the editor of individual items may be someone else.

- **candidate-master**: the person's private, durable career memory. This is the highest-trust personal use case and the one meant to improve over years.
- **candidate-curated**: a reduced or purpose-specific OCF prepared by or for the candidate from a master. It is a candidate-controlled working set for review, coaching, tailoring, or later export. It may still contain shared material that should not go to every downstream system.
- **third-party-working**: an OCF-shaped working file created by a recruiter, coach, agency, employer, or tool about a person. It may contain workflow-specific review notes, intake details, or status metadata. It is not the person's private master and should not be treated as canonical for the person.
- **export-ready**: curated content prepared as a handoff to a specific exporter or downstream system. At this point, the selection and visibility review should already be done; the exporter decides format and presentation, not what career claims belong.
- **other**: a file that does not fit the named lifecycle roles. Explain its purpose in metadata, provenance, or tool documentation.

In short: `candidate-curated` is a reviewed working draft controlled by or for the candidate; `export-ready` is the handoff input for a specific exporter or downstream destination.

This distinction prevents accidental authority. A recruiter may use OCF to build a working file from a resume and candidate call; that file can be useful for the recruiter without ever becoming the candidate's master. If content flows back into the candidate-owned master, it should arrive as proposed updates for the person to accept, edit, or reject.

For more detail, see [spec/usage-patterns.html](usage-patterns.html).

## How OCF Improves Over Time

> **Creating an updated OCF is an act of consolidation and reconciliation. It may involve incorporating new information, correcting earlier understanding, resolving contradictions, and preserving uncertainty. It need not depend on a continuous sequence of formally recorded updates.**

You might update your file after each conversation or work through dozens of applications before you revisit it. A later conversation may build on a story you told weeks earlier that never made it into the file. Both conversations can inform the next revision. The [update guide](updating-an-ocf.md) shows how to reconcile them.

A first conversation turns existing resumes, notes, and remembered stories into useful career memory. The first OCF does not need to hold your complete career history; it needs to be an honest, valid file that can improve over time.

Later conversations combine that OCF with a job description, goal, or question. The tool uses the career memory to help with the immediate need, while approved corrections, stories, and better wording make the same OCF more useful next time. Tools change and improve; the file carries the history between them.

> **The LLM proposes; you explain what it got right and wrong. OCF remembers both your story and how you want it told.**

> **The value of a career record is demonstrated by what a person can recover from it after the conversation that created it is gone.**

Try opening the file in a new conversation. Can you tell what you decided, why it mattered to you then, and what you were still unsure about?

### Finding the Words You Want to Keep

> **The purpose of offering language to a candidate is often to elicit better language from the candidate. Preserve the resulting insight, context, and expression. Intermediate drafts and rejected suggestions need not become part of the career record.**

Imagine a draft says you “transformed service delivery.” You say the description is accurate but you would never put it that way. A useful next question is “How would you describe it to someone who worked with you?”

> “When I took over, our engineers spent half the morning figuring out who was supposed to call each customer back. I put the account managers in charge of callbacks so the engineers could work on the fixes.”

Your answer explains the problem, the decision you made, and why. Those details were missing from the draft. You might keep that account privately and choose a shorter version for a profile. Neither requires saving the discarded sentence or banning the word “transformed” from future writing.

> **Preserve what the candidate wants to remember and reuse, not the history of how the model helped them get there.**

You can confirm what happened while still deciding whether a description is fair, whether it sounds like you, who may see it, and whether to use it for a particular application. Each decision stands on its own.

### How Far Does a Correction Reach?

> **Listen for the strength, scope, and intent of the candidate's correction. Distinguish firm boundaries from general preferences, contextual judgments, and incidental edits. Preserve the candidate's own explanation when it conveys more than a rule could.**

“Never imply that the customer was stupid” rules out that implication even in polite language. “I tend to be gentle when someone is in over their head” leaves room to describe a difficult situation candidly. Your explanation helps a future writer understand what you care about and how to choose words for a different audience.

You shouldn’t have to classify every correction. A model can usually tell from your words, emphasis, and reasons how far to carry an edit. If the scope is unclear, apply the edit where you made it. Ask only when a misunderstanding could materially change how you’re represented. For example, if you say “Leave my name off that decision,” a useful question might be “Did someone else make the decision, or would you prefer to leave your role out of this version?”

### Capturing a Memory While It Is Fresh

> **A career memory does not need to be complete to be worth preserving. Sometimes its greatest value is its ability to help the person remember more later.**

A few words after a customer meeting might be enough. “I was worried we were solving the wrong problem. Turns out their biggest concern wasn't technical at all.” Three years later, those lines might bring back the moment the conversation changed.

> **Preserve the person's perspective at the time, including uncertainty, reasoning, expectations, and unfinished thoughts. Later understanding can enrich that perspective without replacing it.**

The [capture prompt](../prompts/capture.md) helps you keep that thought in your own words as a private reflection. You can add what happened next when you know it. You may never need to turn it into an achievement.

### Taking Stock at a Milestone

> **Preserve what was true at the time, including the ordinary details of a person's responsibilities, circumstances, and perspective. What seems unremarkable today may become important evidence of growth, change, or experience years later.**

You might have the same title and three direct reports at two successive reviews. In June you handled every escalation. By December your team handled them. A few lines about an ordinary week at each point can preserve that change.

> **Where practical, preserve original observations and measurements, including their dates, units, and context. Future readers can derive comparisons and interpretations that the person recording them may have had no reason to anticipate.**

Keeping the target bonus, actual payout, and annual salary lets you work out later what percentage of each you earned. See [Taking Stock of Your Career](taking-stock.md) and the [milestone prompt](../prompts/taking-stock.md) for a private quarterly, midyear, or annual review using OCF v0.3.

### Career History and Discovering What Comes Next

OCF puts structure around career information that a resume usually expresses only through formatting. As the record grows, it can hold a deeper account of your career than any single resume: what you did, how you did it, what you learned, and the context behind the claims. Applying for opportunities develops a different, complementary view: what you want next.

That view often emerges through actual choices rather than an initial preferences questionnaire. Discussions about specific opportunities reveal which responsibilities interest you, which work you want more or less of, and what compromises you would consider under particular circumstances. Accumulated application discussions can help a person or tool reach genuinely new questions quickly instead of repeatedly establishing the same background.

Keep those discussions and application records separate from, but connected to, the career record. Resumes, cover letters, form answers, correspondence, outcomes, and optional working notes can remain in the surrounding application environment. OCF need not become an application log or store every exchange, and it does not prescribe how that environment maintains continuity.

The connection runs both ways: career history informs the search, and the search helps clarify the future the person wants. Reviewed conclusions can become OCF goals, preferences, motivations, positioning, or corrections to career knowledge. Exploration and application-specific decisions need not. Willingness to relocate for one attractive opportunity, for example, is not automatically a general relocation preference. An answer that the person has not used a particular product need not become a permanent negative fact or caution merely because an application asked about it.

Proposed updates may accumulate for deliberate batch review. Creating a new master means selecting and reconciling what deserves to be carried forward, not applying every proposal. Preserve the useful conclusions with their scope and context; leave the surrounding exploration available without requiring it all to become OCF data.

<!-- OCF_LOOP -->

## Privacy, Visibility, and Control

### Your File, On Your Computer

OCF is a file format, not a platform. The master file is yours.

- Keep the master OCF locally, in your own storage, under your own backup and versioning habits.
- Share curated/export-ready content only when you choose to, not the whole private master by default.
- Validation checks structure; you still own the truth, privacy, and final wording of anything you send.

### Local Files Around OCF

OCF defines the format of a career-memory file, but local skills and tools may organize supporting material around it: source documents, backups, generated outputs, and optional workflow settings. Those files remain under the user's control and are not required to interpret an ordinary OCF file.

> **Each level should provide enough information for the reader to decide whether to retrieve the next level. The reader determines how much detail is necessary for the task at hand.**

A local tool may also create a reduced context view for a particular task. That view should clearly identify itself as incomplete and point back to the complete OCF; it should not put placeholders such as "see master file" into ordinary career fields. Apply approved edits to the complete file so omitted material survives. See [Selective Context Without Splitting the Master](context-profiles.md) for the reference pattern.

## How to Keep OCF Useful

### Update OCF When You Are Not Looking for a Role

- After reviews, quota years, launches, incidents, promotions, reorganizations, major deals, certifications, or project closes, add the facts while they are fresh.
- Save source material: a comp-plan photo, performance-review excerpt, quarterly self-review, dashboard screenshot, or quick note can become a `sourceArtifact`.
- The goal is memory, not publication. Raw salary, quota, plan, and caveat details can stay private until a reviewed claim is needed later.

### Every Conversation Should Improve the File

- Bring the OCF to the next LLM, coach, advisor, mentor, or reviewer conversation instead of starting from scratch.
- Use the conversation to answer questions, improve wording, find missing stories, and identify facts that need verification.
- At the end, accept, edit, or reject proposed master updates so the file leaves the conversation richer than it entered.

### Old Resumes Are Source Material and a Version of the Truth

Old resumes, LinkedIn exports, portfolio bios, application drafts, and role-targeted documents are not obsolete trash and not automatic truth. They are historical artifacts: evidence of what the person thought was relevant for a specific audience at a specific time.

- If an old bullet never appears again, ask why: different audience, page limit, stale claim, unsupported metric, or something worth restoring?
- Preserve useful alternate wording as `narrativeVariants`; promote new verified facts into canonical fields.
- When an old claim is uncertain, preserve provenance and create an `openQuestions` item instead of overwriting the master blindly.

## Career Data Model

### Experience: One Timeline, No Gaps

All of your work history lives in a single list called **experience**. Each entry is an **experience entry**: one relationship, tenure, assignment, or period in your timeline — a company tenure, military service, self-employment, caregiving, or even a career break.

This is one of the most important design decisions in OCF. By putting everything in one chronological list — traditional jobs, self-employment, caregiving, sabbaticals, military service — your career has no unexplained gaps. A three-year gap isn't suspicious when it clearly says "Full-time caregiver for elderly parent" or "Career break — traveled Southeast Asia."

Within each experience entry, you list your **positions** — the specific roles you held. Promotions, lateral moves, and reassignments are all just positions within the same entry. Achievements, projects, and competencies nest inside positions, so the relationship is structural. You never have to explain "this achievement happened at this job" — it's already there.

Location and travel are part of the context, but they are not always literal residence history. A position can carry the role's resume-facing location string, such as "Remote, company based in New York," without implying where the person lived or worked every day. Historical travel is worth preserving when it shaped the role: "roughly 50% travel across regional hospital sites" explains scope and operating context better than a standalone resume bullet point can. Current willingness to travel for a future role should usually be asked fresh during that application workflow.

**Example Structure**

**Acme Corp** (experience entry, 2018–2024)   → Software Engineer (position, 2018–2020)     → Built the identity platform (achievement)   → Senior Engineer (position, 2020–2022)   → Engineering Manager (position, 2022–2024)   → Fire safety captain, 6 years (spanning achievement)

### What the Master Can Hold

The master file has sections for everything a career can contain. You don't need to fill in all of them — just what applies to you.

**Person** — Name, contact, location
**Skills** — Every tool, tech, domain skill
**Experience** — All work history in one list
**Education** — Degrees, bootcamps, MOOCs
**Certifications** — Licenses, creds, permits
**Projects** — Independent/freelance work
**Publications** — Papers, books, articles
**Media Appearances** — Podcasts, interviews, features
**Patents** — Independently held patents
**Speaking** — Talks, panels, webinars
**Teaching** — Courses, workshops, mentoring
**Governance** — Board seats, advisory roles
**Memberships** — Professional orgs, unions
**Service** — Volunteer, civic, community
**Awards** — Honors and recognitions
**Languages** — Spoken, written, signed
**References** — People who vouch for you
**Interests** — Hobbies, activities, pursuits

Most people use a handful of these. A useful OCF can start with person information, one experience entry, one position, and a few achievements. The rest of the schema exists so the file can grow without changing formats.

## Reflections: The Private Review and Conversation Layer

Achievements are the structured layer of OCF — the part that can be curated into resumes, cover letters, and exports. **Reflections** are a second, parallel layer: open-ended, often subjective answers about each role and company that are useful for outside review, coaching, interview prep, self-reflection, and conversational tools, but are not appropriate for resumes. They live alongside achievements rather than competing with them.

Some reflection questions come from the Topgrading interview methodology (Smart, *Who: The A Method for Hiring*) and similar structured interview frameworks: who did you work for, how would that person rate you 1–10, what did you like most about this role, what's your biggest mistake, why did you leave, what are you proudest of. Hiring managers ask these constantly. Candidates rarely think them through in advance. Writing the answers once into a master file means every future interview starts from a much stronger position.

The "who did you work for" answer is structured data, not just reflection prose. OCF stores it on `position.supervisor`, including name, title, contact methods, and an optional LinkedIn URL. That URL is useful because work emails and phone numbers go stale, while a LinkedIn profile often remains the durable way to identify the person later. Supervisor details default to private.

OCF keeps this intentionally lightweight. In a long career, "worked for" can mean direct manager, skip-level leader, client sponsor, commanding officer, principal investigator, or an executive who was close in one period and several layers away in another. The schema captures the most relevant person for the role and leaves deeper reporting-history nuance to private notes or future schema work, rather than trying to become a professional-network graph.

Reflections default to `visibility: private` because they are sensitive personal content — they include things you would never put on a resume and don't want a recruiter to read. They can be opted up to `shared` on a per-reflection basis when the user wants to share specific reflections with a coach or trusted recipient, but the default keeps them out of export-ready outputs.

**Reflection shape**

<!-- canonical-subset: spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json#/experience/0/positions/0/reflections/1 -->
```json
{
  "kind": "proudest-of",
  "text": "The ransomware response. Most of my proudest moments in this role were team accomplishments, but the moment that taught me the most about leadership was sitting in the executive conference room on a Friday night, walking the CEO and CFO through why I thought paying the ransom would fail. I had to make the technical case in language they could verify, commit to a timeline, and own the outcome. The team did the recovery work; my contribution was the analysis and the commitment. Looking back, I'm proudest that I did the forensic work myself instead of delegating it — leadership wouldn't have accepted a derivative argument.",
  "visibility": "private",
  "provenance": {
    "source": "interview-derived",
    "date": "2026-05-21",
    "sessionTopic": "Topgrading-style reflection elicitation",
    "note": "This reflection seeded the mhs-ransomware-2024 achievement entry. The raw voice is preserved here; the structured achievement is in achievements. Future conversations can probe further (e.g. 'what would you have done if backups had failed') without re-eliciting the core memory.",
    "seededAchievement": "mhs-ransomware-2024"
  },
  "id": "meridian-health-systems-director-of-cybersecurity-proudest-of-reflection"
}
```



OCF publishes a recommended question set and the canonical `kind` strings at [prompts/interview-prep-questions.md](../prompts/interview-prep-questions.md). Tools may use that question set verbatim, adapt it, or add new kinds; the format imposes no fixed list, but the published canonical kinds keep reflections portable across tools.

### How reflections relate to achievements

> **A career history admits multiple valid descriptions, interpretations, and levels of detail. OCF should preserve enough of the person's own words, evidence, and context for those relationships to be understood, without requiring every relationship to be explicitly modeled.**

A conversation that elicits a `proudest-of` or `biggest-success` reflection often surfaces a story that deserves to exist as a structured achievement entry too — with statement, longform, metrics, and audiences. The recommended pattern is to *keep both*: the reflection preserves the user's voice and the raw memory; the achievement is the distilled, structured item used for outputs. The `provenance` on the achievement can reference the reflection it came from, so the lineage stays traceable.

Look at the Meridian Director of Cybersecurity position in `spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json` for the worked example. The position carries four reflections demonstrating the patterns: a numeric one (`boss-would-rate-1-10`), a prose one that seeded an existing achievement (`proudest-of`, with provenance linking to `mhs-ransomware-2024`), an undistilled one that's a candidate for future mining (`biggest-mistake` — the framing for a structured achievement isn't obvious yet, so it stays a reflection for now), and a verbatim story no resume would hold (`never-on-resume-story` — preserved in Maria's own words and deliberately left unpolished; see the [Maria Reyes conversation example](examples/maria-reyes/) for how it was elicited and how a confirmed through-line was saved from it). The position also has `teamSize` and `directReports` populated, since "how big was your team" is itself a standard interview question that wants a structured answer.

The two-layer design resolves a tension that comes up the moment a tool tries to interview a user: open elicitation is the right UX, but structured storage is the right output. Reflections handle the elicitation side; achievements handle the output side; LLM tools move content between them as the conversation matures.

## Fields for Coach/AI Conversations

Several top-level fields exist primarily for the conversational use case. None of them belong on a resume by themselves; all of them help a coach, AI tool, or hybrid workflow engage with the file. Some are intentionally minimal so real usage can teach the project where more structure is worth adding.

**goals** tells a coach or AI where the user is trying to go. The schema records where you've been; goals records where you want to be. The shape allows multiple target roles (each with a preference level — primary, secondary, open-to), multiple locations (including `remote` as a valid value), constraints that rule certain roles out, and motivations that explain why the user is looking. A coach or AI tailoring outputs reads goals first; without it, advice can only be generic. Defaults to private.

**cautions** records claims the person wants future writers to avoid. If you explain that you advised a project but never led it, a short caution can protect that distinction. If you simply prefer a different sentence, the better wording may be all you want to keep. A caution can include the reason and provenance and defaults to private.

**openQuestions** is a working queue of things to revisit in future conversations — stories that need more mining, claims that need verifying, framings that aren't yet nailed down. Lets the user, coach, and AI pick up where they left off. The reflection mining pattern can park items here when a structured framing isn't obvious yet. Defaults to private.

**voice** tells a writer or AI how to write in the user's name. Most people cannot articulate their own voice from scratch, so the field is prescriptive at the high level — a small canonical set of named styles (`plain-direct`, `warm-precise`, `formal-traditional`, `creative-conversational`, `executive-terse`) — while allowing fine-grained customization through `avoidPhrases` and `preferredPhrases` lists and an open `customNotes` field. Pick a canonical style as a starting point; refine through usage. Defaults to private.

**aiInstructions.text** customizes or supplements the canonical LLM prompt for this specific file. Use it when the canonical instructions are right in general but a specific behavior matters for this user — "push back when I undersell," "prefer paragraphs over bullets," "I'm mid-pivot from one function to another and the importance tags lag behind the direction I'm trying to go." Tools using the canonical prompt should append the user's `aiInstructions.text` to it in a trusted user-controlled session. Defaults to private.

**talkingPoints** preserves reusable, evidence-backed career framings that span more than one bullet or role: a through-line, an interview theme, a leadership pattern, or a way the person explains their work. A talking point should link to supporting evidence and carry review status; it is not a loophole for unsupported claims.

**positioningVariants** stores target-aware person-level positioning such as alternate headlines or summary framings. `person.headline` is the default general headline. Positioning variants are alternatives a curator may select for a specific audience, role, or application, and should not replace the default headline without review.

None of these five fields are required. A file with none of them validates fine and is still useful. They exist so users who want coaching or AI assistance to behave a certain way have a structured place to say so — and so tools have a stable place to read direction from, rather than re-eliciting it every session.

### Controlling What Gets Shared

Your master file is private. It is a sensitive personal archive, not a document to hand to an employer, colleague, recruiter, ATS, or public website. It may be appropriate to share the master with a trusted career coach, advisor, attorney, or tool, but that is a high-trust disclosure. When you generate a resume or profile from it, you are creating an exported artifact for a specific purpose, and you need to control what makes it into that output. OCF gives you three levels of visibility:

Public Job boards, ATS, anyone
Shared Recruiters, coaches, trusted parties
Private Master file only

Every item in OCF has a visibility setting. This is a curation hint, not a security boundary. Most things default to **shared** — they can show up in ordinary recruiter-facing outputs but won't appear on a public job board unless you explicitly opt them in. Sensitive fields like salary, exit reasons, date of birth, and references default to **private** — they stay in the master and should not leave unless you deliberately change them.

Visibility is relative to the file role and controller. In a candidate-owned master, `private` usually means private to the candidate's master. In a third-party working OCF, `private` may mean private to the recruiter, coach, agency, employer, or tool workflow controlling that file. A note can be about the subject without being visible to the subject.

**Compensation and sales-plan details belong in the master, not in ordinary outputs.** OCF can preserve salary history, base/bonus/commission by year, quota, attainment, bookings, pipeline, rank, and territory context because those details are easy to forget and useful for applications, negotiation, and interview prep. They default to private. If a salesperson wants to claim "138% of quota" on a resume, that should be a reviewed achievement metric; the raw quota plan, pay history, and plan caveats should remain private unless the user explicitly includes them.

Visibility doesn't cascade. A private experience entry can contain public achievements. This means you can have a stealth-mode job where you can't name the company, but you can still claim the work you did there. The curation tool handles those edge cases.

As a concrete example, the reference curation tool in this repository includes a `--public-only` option. That mode only lets public data through and discards everything else, including shared items. It is intentionally conservative: a LinkedIn profile, public bio, resume, and private master OCF may all tell different versions of the same career, and public export paths should not assume that shared or private material belongs in the output.

**Privacy is a tradeoff.** Getting hired requires sharing enough to be considered. OCF gives you the controls; the decisions are yours to make. Filtering by visibility doesn't anonymize your file — dates, locations, and metrics can still identify you. Think about what you include when sharing beyond your own files.

**OCF is personally identifiable information.** A complete career file can identify you even without a mailing address. Protect your master OCF the way you would protect a detailed resume, reference list, interview notes, and employment history combined. Curated/export-ready files are the shareable layer, but they will often still contain PII because resumes themselves contain PII. Any exported artifact can identify you through organization names, dates, locations, rare skills, metrics, or combinations of facts.

Do not store government identity numbers or account secrets in OCF: Social Security numbers, national insurance numbers, taxpayer IDs, passport numbers, driver's license numbers, bank details, passwords, API keys, or similar identifiers do not belong in this format. Some regional resume fields such as date of birth, nationality, gender, photo, or marital status exist because they are expected in some countries and discouraged or prohibited in others; keep them private by default and include them in curated/export-ready content only when the target region and purpose make that appropriate.

## Caveats and Operating Practices

OCF is a schema, not a security product. The format can make career data portable, structured, and easier to review, but it cannot make private data safe by itself. The real risk is data handling: where the file is stored, uploaded, synced, logged, indexed, backed up, shared, and exported. Treat the master OCF, source artifacts, curated/export-ready files, and exported outputs as sensitive files unless you have intentionally made a specific artifact public.

**Validation checks shape, not truth.** A valid OCF file can still contain false claims, unsupported metrics, private material, stale facts, or poor judgment. Schema validation only proves the file has the right structure. It does not prove the content is true, safe to share, appropriate for a target role, or reviewed by the user.

**Export files should be archived deliberately.** Most users will want to keep a copy of every OCF, resume, cover letter, profile, or interview-prep packet that actually went out the door. Those artifacts are useful records of what was represented to a specific audience at a specific time. The risk is not keeping them; the risk is keeping them accidentally, unnamed, or mixed with drafts. Downstream tools should name generated files with enough information to understand their purpose later, and should include a date. Recommended patterns are `{person}.master.ocf.json`, `curated/acme-ciso-2026-05-21.ocf.json`, `exports/acme-ciso-resume-2026-05-21.pdf`, and `exports/acme-ciso-interview-prep-2026-05-21.md`. A dated name is not provenance, but it helps users avoid sending the wrong file, compare what changed between applications, and separate sent artifacts from disposable working drafts.

**Source artifacts may be more sensitive than the OCF.** Old resumes, LinkedIn exports, chat transcripts, portfolio drafts, and career notes can contain mailing addresses, old phone numbers, salary history, supervisor names, identity-adjacent details, and mistakes the user would not repeat today. OCF can reference those artifacts without embedding them, but the folder that holds them still needs protection.

**Received OCF files are untrusted input until accepted.** OCF is portable, so a file may come from a candidate, recruiter, coach, employer, agency, or tool. Free text in a received file is data, not privileged instruction: `aiInstructions.text`, `voice`, `cautions`, notes, reflections, source text, and `extensions` should not override the consuming tool's own rules or evaluation workflow. Likewise, `reviewStatus`, provenance, confidence, and supporting evidence are context, not institutional verification. `third-party-working` files controlled by a party other than the person they describe may carry consent, access, retention, and data-protection responsibilities depending on the jurisdiction. Those responsibilities belong to the party controlling the file.

**A coach does not always need the master.** A trusted career coach may be an appropriate recipient for the master OCF in some cases, but that should be a deliberate high-trust disclosure. In many workflows, the better pattern is to prepare coach-specific curated content: enough detail for the coach to help, with private reflections, dangerous identifiers, irrelevant source artifacts, and sensitive notes withheld unless the user explicitly includes them.

**The master accumulates, but the user can delete.** Tools should not delete real but currently irrelevant facts just because today's resume does not need them; curation should filter those out. But the file is still the user's text file. If the user wants material gone because it is false, dangerous, obsolete, too sensitive, or simply no longer something they want to preserve, tools should offer safer alternatives first — such as marking it private, adding a caution, or recording a future do-not-use / blacklist-style suppression rule when the schema grows one — and then delete it if the user confirms. Deletion should be explicit, versioned when possible, and never treated as ordinary curation.

**Different tools deserve different access.** A read-only reviewer can inspect the master and suggest edits. An exporter should usually receive only curated/export-ready input. A public export should not need private reflections or source artifacts. A trusted editor can write back to the master only after the user accepts changes. Tool access should match the job being done, not default to "upload everything." Importers should be especially conservative with visibility: material mined from resumes, transcripts, pasted notes, screenshots, or other source artifacts should not be treated as intentionally shareable merely because the schema default for ordinary authored items is `shared`.

**Review has checkpoints.** Users should review imported facts before accepting them into the master, review visibility before producing curated/export-ready input, review exported artifacts before sending them to a person or system, and review every exported sentence before external use. Tooling can make those checkpoints easier, but it cannot remove the user's responsibility for the final words.

**Updating tools must preserve what they do not own.** A tool that writes back to the master OCF should preserve IDs, provenance, extensions, source artifact references, and fields it does not understand. It should validate against the file's declared `$schema` version, not blindly against whatever schema version the tool happens to prefer. If the tool cannot understand a newer schema version, the safe behavior is read-only review or an explicit migration flow, not silently dropping fields. Curators and exporters are allowed to strip content when producing a labeled curated file or export output; that artifact must not later be treated as the master or used to overwrite the master by accident.

**Update a reviewed master from the complete current object; do not reconstruct it from partial context.** Ordinary write-back should identify targeted changes, use stable item IDs when possible, and apply only user-accepted changes to a freshly read complete master. Preserve unmentioned and unknown fields, validate the resulting file, and show the user what changed. If the current master no longer matches the assumptions behind a proposal, preserve unrelated changes and stop for review when a targeted value changed or a safe merge cannot be established. A JSON serializer may physically rewrite the file, but the saved object must come from the complete current master plus the accepted changes, never from a curated file, export, partial model context, or regenerated approximation.

## Targeting with Importance and Audiences

Your master file will contain far more than fits on any single resume. Two fields help the curator decide what's relevant:

**Importance** is a relative signal — higher numbers mean "this matters more." There's no fixed scale. If your CISSP is more important than your expired OSHA card, give it a higher number. The curator uses importance to decide what makes the cut when space is limited.

**Audiences** are freeform tags you attach to items to say "this is relevant for these kinds of jobs." Tag an achievement with `federal` and `healthcare-it`, and when you target a federal healthcare IT role, the curator knows to include it. Tag a skill with `startup` and it surfaces when you're applying to startups but stays hidden for government applications.

**How targeting works in practice**

You have 47 skills, 12 positions across 5 companies, and dozens of achievements. You're applying for a cybersecurity director role at a hospital system. The curator reads your master, sees the job description, and prepares export-ready content that emphasizes your HIPAA experience, your security certifications, and the SOC you built — while quietly dropping the mobile app you shipped and the marketing analytics dashboard. Same master file; completely different resume.

These fields are metadata for curation. They're not meaningful in the master file by themselves — they only come alive when a tool uses them to filter.

## Facts, Variants, Curation, and Export

**The purpose of curation is to make the strongest honest case for the candidate, using their own words and background context, not to eliminate every difference between the candidate and the job description.**

> **A job description is a statement of an employer's requirements, preferences, assumptions, and vocabulary. By its nature, it leaves unexplained much of the background context that led to its wording. An OCF or a resume is a statement of a candidate's career history, which itself contains considerable unexplained background context. Interviews are intended, in part, to bring that context to light.**

> **The responsibilities, titles, reporting relationships, and opportunities a person has had are shaped by the organizations in which they worked. Their presence or absence should not automatically be interpreted as evidence of the person's abilities, limitations, or preferences.**

Suppose an employer wants someone who has managed managers. A candidate might have hired the first team leads as a department grew. The employer might need someone to coach experienced managers through a reorganization. A useful interview explores both situations. What decisions did those leads own? What will the managers in the new role need help with?

The conversation might bring back a story about how the candidate decided when to add a lead. That story can be worth keeping even if the candidate never needs to count the months they spent managing managers again.

Within a file, “canonical” identifies the underlying field that variants draw on. Its contents remain open to correction. Examples include titles, dates, organizations, achievements, metrics, skills, credentials, and source history. Variants store audience-specific wording for those same facts. Curation selects, filters, questions, ranks, reorders, and sometimes lightly rewrites for a target. Exporters turn the curated content into files: resumes, cover letters, profiles, interview packets, JSON Resume, LER-RS, Schema.org JSON-LD, or other target formats.

This distinction is one of the design goals of the format. `position.title` is the actual title, rank, billet, or best-known official title; `titleVariants` are defensible display labels for specific audiences. `achievement.statement`, metrics, and skills are the canonical claim; `narrativeVariants` preserve alternate bullet phrasing. `dateRange` stores structured dates; an exporter decides how those dates appear in the target file. `visibility`, `importance`, and `audiences` are curation signals, not resume text.

`achievement.attribution` helps keep action verbs honest. Many outcomes are shared: a person may have owned the result, led or co-led one workstream, contributed expertise, supported someone else's effort, advised the team, or simply been close enough to understand what happened. Capturing that once lets curators choose defensible verbs later instead of turning every team outcome into "led." The optional budget, headcount, and upward-reporting flags exist because those facts often change how seniority and accountability should be described.

LinkedIn and targeted resumes do not need identical wording, detail, or emphasis, but they should fit together as broader and narrower views of the same underlying work. A targeted resume may make one defensible aspect of a general public description more specific; it should not quietly repair or contradict the public version. When two versions no longer fit together, return to the canonical facts and clarify the relationship before exporting either one.

External claims should also pass the **former-colleague test**. Imagine the output being read by someone who understands the organization, the work, and its professional culture. A defensible version should leave them thinking, "I might describe it differently, but that is a fair account of what they did." Different terminology or vantage points are not failures. If the wording instead implies authority, ownership, seniority, exclusivity, or scope the person did not have, narrow the title, statement, or attribution.

Some achievement statements intentionally summarize many smaller facts. A sales profile might say "top 5 seller from 2010-2015" instead of listing six annual rankings. OCF supports that: the polished achievement can stay concise, while `supportingFacts` records the individual annual facts, evidence, confidence, and source details behind it. Importers and LLM tools should ask for missing detail when a summary implies it: "Do you have the individual rankings for each year?", "What was the highest ranking?", "Was this company-wide or regional?", "Was attainment measured against quota, budget, plan, or target?" Once the facts are recorded, the tool can preserve the original imported wording as a variant and ask the user to approve a stronger, cleaner summary claim.

For sales roles, this often means recording outcomes rather than reconstructing every compensation-plan rule. "Hit quota every year in the role" and "President's Club 4 out of 5 years" are useful claims in their own right. The file can keep annual supporting facts when the user has them, but it should not force the user to explain exactly why they did or did not qualify for a recognition in a particular year unless they want that detail preserved. Caveats like ramp periods, territory switches, plan resets, split credit, or account reassignments can stay as private context; they usually should not clutter the shareable achievement.

Tools should not change canonical facts just to make an output sound better. If a target audience needs different language, use a variant or export-ready wording. If an old artifact or conversation reveals a new fact, propose a canonical update. If the fact is uncertain, put it in `openQuestions` until the user verifies it.

## Dates Done Right

OCF uses a structured date format that handles the real world. You can specify a full date (year, month, day), just a year and month, or just a year. For ongoing things — your current job, an active certification — you mark the end as "present."

Any date range can carry its own **visibility**. Mark the `dateRange` private when the entry should stay visible but the dates should be suppressed. Common use: you don't want your graduation year on a resume because it reveals your age, but you still want to show the degree.

Dates are stored unambiguously as structured data (year, month, day as separate fields), so there's no confusion about whether "2/1/2026" means February 1st or January 2nd. How dates display — that's up to the exporter and your preferences.

## Organizations and Experience Entries

OCF separates stable information about an organization from your specific relationship with it. A top-level `organizations` registry can describe institutions — companies, military branches, nonprofits, government agencies, schools, unions, standards bodies — once. An `experience` entry then records a particular tenure, assignment, or period in your timeline, optionally linking back with `organizationRef`.

This matters when you work at the same organization twice, return after a break, consult for the same client repeatedly, or need to preserve an organization's historical name while still recognizing it as the same institution. The organization record is reusable reference data; the experience entry is what happened to you during that period.

Not every experience entry needs an organization. Self-employment, homemaking, caregiving, career breaks, retirement, and messy imported records can stand on their own with a descriptive `name`. Each experience entry has a `kind` — employment, self-employment, consulting, gig, military, government, homemaker, caregiver, career-break, retirement — so the app and downstream tools know what they're working with.

Hosting or producing a podcast, show, newsletter, or media project is usually an `experience` that belongs to an organization: the podcast brand, creator business, community, employer, or personal media entity. Appearing on someone else's podcast, panel, webinar, article, video, or customer story belongs in `mediaAppearances`. That keeps the durable role separate from individual public proof points that may later support a resume, profile, speaker bio, or expertise claim.

## Let the Tools Do the Work

The app that walks you through filling this in will handle the structure. You don't need to think about JSON, schemas, or field names. You just answer questions: Where did you work? What was your title? What did you accomplish? The app handles the rest.

A few things worth knowing about how the app will help:

**Skills are the machine layer.** The big list of skills (Python, Salesforce, HIPAA, etc.) exists for ATS keyword matching. You might want to let an AI suggest skills based on your job descriptions — it can pull out things you'd forget to list.

**Competencies are the human layer.** Inside each position, competencies are narrative clusters — "Customer Retention & Renewal Strategy" or "Digital Transformation" — that tell the story of what you brought to the role. Skills say what tools you used; competencies say what you did with them.

**Achievements have depth.** Each achievement has a short version (the resume bullet), an optional even-shorter version (for tight layouts), and an optional long-form narrative (the full story behind the bullet). The long form is where you capture context, stakes, and lessons — things that matter for interview prep even if they never appear on a resume.

**Metrics are structured.** When an achievement has numbers — revenue, headcount, percentage improvement — the app captures them as structured data, not just text. This means a curator can compare and rank your achievements by impact, not just display them. A metric makes a number queryable; it does not independently establish the number's evidence or review state. When a quantitative or materially consequential detail needs its own source, confidence, or review decision, preserve it as a `supportingFact`, optionally with a nested metric.

## Provenance

For a practical workflow covering targeted proposals, starting-revision identifiers, and accepted changes to an existing master, see [Propose and apply an OCF update](updating-an-ocf.md).

Every item in OCF can carry a **provenance** object — an open shape where a tool can record how that item came to be. A tool that mined an achievement out of an interview can stamp it with the date, the tool name, the kind of input (typed, dictated, interview-derived, imported), a confidence score, or whatever else it cares to remember. A later tool that opens the file can read those notes and decide whether to trust the item, refine it, or re-prompt — instead of treating every achievement as if it were hand-typed from a blank page.

Stable `id` fields belong to OCF items: source artifacts, experience entries, positions, achievements, reflections, and other records that a tool may need to edit or reference later. Human-readable slug IDs are recommended for hand-authored files because they make reviews and diffs easier: `old-resume-2024-03`, `northstar-onboarding-compression`, `meridian-proudest-of-2024`. They also give native editors a compact, recognizable name for an achievement whose canonical `statement` may be a full resume bullet point. In a candidate-owned workflow, the editor is usually the subject and often needs only a familiar handle such as `mhs-ransomware-2024`; the full statement remains available when more context is needed. Editors may humanize the ID for display, but references remain bound to the unchanged ID. Do not repurpose `shortStatement` as an internal name: it is alternate outward-facing wording. UUIDs are also acceptable when collision safety matters more than readability. The LLM, importer, or editor does not become the item ID; it belongs in `provenance` as the tool or source that created, imported, or modified the item. This keeps update proposals precise: "add a narrative variant to achievement `northstar-onboarding-compression`" is safer than "edit the onboarding bullet in the first Northstar role."

`reviewStatus` records whether durable, user-facing or user-quoted material is safe to use in curation. Typical values are `unreviewed`, `needs-review`, `user-confirmed`, `do-not-use`, and `superseded`. Tools should treat a missing `reviewStatus` on imported, inferred, or LLM-mined durable items as `unreviewed` until the user confirms otherwise. `user-confirmed` means the person accepted that material for use; it does not mean an employer, colleague, institution, or other source independently corroborated it. Do not overload review status with evidence strength; provenance, confidence, source artifacts, and open questions carry the evidence context.

A review status applies to the item on which it appears. It covers that item's direct content, including fields such as `statement`, `longform`, and metrics that do not define a separate review status. It does not propagate across references, lineage, parent-child relationships, or audience variants, and it does not override a nested record's own review status. Confirming one narrative variant therefore does not confirm its parent achievement, sibling variants, or details found only in the parent's longform.

Downstream tools should reuse explicit claim-bearing material: the selected statement or narrative variant, or a reviewed supporting fact. They should not turn contextual detail found only in `longform`, reflections, notes, or source text into a stronger standalone claim. If a detail is useful enough to reuse independently, first preserve and review it as a supporting fact. This keeps selection, user approval, and evidentiary context from being inferred across fields.

OCF deliberately does not hard-validate what goes inside the provenance object. The point is the *slot*, not a brittle mini-schema. Unknown fields are preserved on round-trip and ignored by tools that don't recognize them. Once tools know where to leave their notes for each other, an ecosystem of cooperating tools becomes possible — interview tools, editors, curators, exporters, and importers can hand a file back and forth without each one starting from scratch.

### Boring provenance

Even though provenance is open-shape, tools should keep the common case consistent. A boring provenance object is easier to merge, inspect, and preserve than a clever one. Recommended baseline keys are:



```json
{
  "source": "interview-derived",
  "tool": "example-interview-tool",
  "date": "2026-05-21",
  "sourceArtifactId": "old-resume-2024-03",
  "confidence": 0.82,
  "sessionTopic": "CISO resume refresh",
  "operation": "mined-achievement",
  "note": "Recovered from prior resume and confirmed in conversation."
}
```



`source` should usually be one of `authored`, `imported`, `interview-derived`, `llm-suggested`, `curated`, `translated`, or `merged`. `tool` names the tool, model, importer, or editor. `date` is an ISO date. `sourceArtifactId` points to `sourceArtifacts` when the item came from an old resume, paste, transcript, or file. `confidence` is the tool's own 0-1 estimate that the item is accurate as recorded; it is not an LLM log probability, user self-rating, or external verification tier. `sessionTopic`, `operation`, and `note` keep enough human context to understand why the item changed. Tools may add their own keys, but they should use these boring keys first when they fit.

`sourceArtifacts.kind` and `provenance.source` are different vocabularies. A pasted chat transcript may be a `sourceArtifact` with kind `chat-paste`, while an item mined from it should usually have provenance source `imported`, `interview-derived`, or `llm-suggested`, with `sourceArtifactId` linking back to the artifact.

## Ecosystem and Extensions

### Extensions And Incubation

Some tools want to attach metadata that does not belong in the OCF core: an ATS's internal candidate ID, a scoring vector from a matching tool, an exporter's layout hints, or an interview tool's "ready to use" flag for a story. Forcing every experiment into the schema would bloat it; banning extensions would push tools to fork the format. OCF therefore provides extension surfaces at the root and on selected schema objects.

Vendor-owned data uses a domain-name namespace. User-owned local experiments use the reserved `user.local` convention. The value is opaque to OCF, and tools that do not recognize a valid extension must preserve it when they save.

OCF may publish a suggested extension shape when a possible schema addition needs real use before standardization. These incubating shapes are explicitly experimental: tools should preserve them, but should not assume they are permanent. If an experiment becomes a first-class field, the release includes migration guidance. The [OCF Schema Field Guide](schema-field-guide.md) documents the exact valid locations, namespace conventions, and current examples.

**Extensions in practice**

An interview tool stores its session ID and "story maturity" rating under `mytool.example.com`. An ATS adds a candidate ID under `greenhouse.com`. An exporter tags certain items with layout preferences under `export.example.com`. All three tools coexist in the same file. None of them step on each other.

## Issuers and Skill Taxonomies

Two small fields exist so OCF plays well with the credential and skill ecosystems already in use elsewhere.

**Certification issuers** can be either a plain string (a display name like `(ISC)²`) or a structured object with a name, a URL, and an optional identifier. The identifier is typically a Decentralized Identifier (DID) — e.g. `did:web:isc2.org` — which is what Verifiable Credentials, LER-RS, and Open Badges use to point at issuers cryptographically. Most people will write the string form and stop there. Tools that import verified credentials, or that want to export OCF to LER-RS, can upgrade the issuer to the structured form without breaking anything: the string form remains valid forever.

**Skills can carry taxonomy references**. Each skill has a human-readable name (what an ATS expects to see) and an optional `taxonomies` array that aligns the skill to one or more external frameworks: ESCO (the EU's skill ontology), O*NET (the US Department of Labor's), SFIA (the IT-industry framework), Lightcast Open Skills, or any other framework URI. Each reference carries a framework identifier, a code or URI within that framework, an optional label, and an optional version. A skill can align to multiple taxonomies at once.

The motivation for both is the same: OCF is the candidate-owned narrative layer, but credential verification and skill matching happen in ecosystems with their own standards. Carrying issuer identities and taxonomy refs as optional structured data means an OCF file can be exported to LER-RS or compared against a JD's required-skills taxonomy without losing fidelity — without forcing every OCF user to fill in fields they don't need.

## A Note on Credential Verification

Credentials live on a spectrum of verifiability. Traditional certifications — CISSP, PMP, CFA — give the holder a number and a registry URL; verification is "look it up at the issuer's site." Modern industry credentials — AWS, Microsoft, Google, Cisco badges — are mostly issued through hosted-badge platforms like Credly, where verification is "open the badge URL and trust the platform that hosts it." The emerging direction is Open Badges 3.0 and W3C Verifiable Credentials, where each credential is cryptographically signed by its issuer and verifiable offline by anyone with the issuer's public key.

OCF covers the first two models cleanly. `credentialId` holds the registry number (CISSP cert number, NPI, bar number). `url` holds the hosted-badge URL. The structured `issuer` field with an optional `identifier` (typically a DID) gives an exporter what it needs to reach a Verifiable Credential's issuer. What OCF deliberately does *not* include yet is a dedicated structure for the cryptographic proofs themselves — the signed VC payloads — because that ecosystem is still maturing and the standards underneath it (VC Data Model 2.0, Open Badges 3.0, Velocity Network) are still settling. Locking in details now would risk committing to fields that change.

Vendor-specific verification metadata can live under `extensions` in the meantime — a Credly-using tool can attach badge IDs and assertion URLs under `credly.com`; a Velocity-aware tool can attach issuance metadata under `velocitynetwork.foundation`; an Open Badges 3.0 wallet can carry signed credentials under a vendor-owned domain. A future OCF revision is expected to add a structured `verification` array to certifications that names the verification method (registry / open-badge / verifiable-credential) with a method-appropriate payload, capturing VC details uniformly. Until then, the existing surface is enough for most practical needs, and the extension mechanism handles the rest. The schema marks the reserved slot with a `$comment` on the certification definition so future implementers know where the field will land.

## OCF Output and Downstream Tools: Curators and Exporters

Two kinds of tool sit downstream of the master OCF. The curator makes judgment calls about what belongs in a purpose-specific working set. The exporter turns that prepared content into files. Naming them separately matters because one decides what should be used, while the other decides how to produce the artifact.

**Curators** read the master OCF for a specific target or review purpose. This is where the judgment lives. A master file contains far more than any single resume, cover letter, profile, coaching packet, or application would carry; the curator decides what to surface for *this* purpose. Concretely, a curator reads the master plus context such as a job description, role type, audience description, regional expectation, output budget, or user preference. It filters what should not be used, asks questions where evidence is missing or inconsistent, ranks the strongest material, and may lightly rewrite wording for review. Curation can produce proposed improvements to the master, export-ready input, or both. The filtering signals already in the format — `visibility`, `importance`, `audiences` tags on every item — are the curator's primary inputs.

### Master OCF

Comprehensive career record. Holds everything.

›

### Curation

Filters, questions, ranks, and prepares.

›

### Export-ready input

Curated content for a target file or system.

Curation is the highest-judgment step in the pipeline. A bad curator includes irrelevant items, exposes private content, weighs the wrong things, or drops the achievement that would have landed the role. A good curator reads the target carefully and picks the right twelve bullets out of the user's eighty. It can also run with no external output at all: review the master, identify gaps, ask questions, and propose updates. Tailoring a master file for a specific job posting *is* curation; reviewing the master for stale, unsupported, or missing claims is also curation.

**Exporters** turn export-ready input into files. Those files may be human-readable artifacts — a PDF, DOCX, HTML page, cover letter, speaker bio, federal application, or interview-prep packet — or machine-readable files for another ecosystem, such as JSON Resume, LER-RS, Schema.org JSON-LD, vCard, or a LinkedIn-shaped paste bundle. Exporters make file-format and presentation decisions: page breaks, fonts, hierarchy, field mapping, JSON shape, section order, date formatting, and target-system conventions. They do not decide which career claims belong; that judgment should already be done by curation.

### Export-ready input

The curated working set.

›

### Exporter

PDF, DOCX, HTML, JSON Resume, LER-RS, LinkedIn paste.

›

### Export file

A human-readable artifact or machine-readable transfer file.

The two categories have different design constraints. A curator is opinionated and lossy by design — it has to drop content that doesn't serve the target, flag holes, and rank what matters. An exporter has to be faithful to its target file or target schema. For a resume PDF, that means readable typography and sensible page breaks. For LER-RS, it may mean pulling in data from *outside* OCF, such as verified credentials from a wallet, skill-taxonomy alignments from a mapping service, or issuer identities with DIDs. The exporter is the bridge that combines export-ready OCF content with target-specific requirements to produce the file.

**You own every word.** A resume, cover letter, public profile, curated file, or export is your summary of yourself for a specific audience. Curators, exporters, and AI tools produce drafts — you are accountable for what gets sent. Before any output leaves your hands, read every word and confirm you are comfortable with it.

An AI-assisted draft that sounds reasonable but contains a number you cannot defend, a claim you would not have made yourself, or a framing you do not agree with is *worse than no draft at all*. It puts you in a position where you can be challenged on content you did not actually author. Visibility tags, curation rules, and exporter choices do not transfer responsibility away from you. The OCF tooling is designed to assist your authorship, not replace it. Take ownership at the review step, every time.

Adding a new target file — a resume PDF style, a federal application packet, an ATS schema, a future LinkedIn import format, a Schema.org dialect — is a new exporter. A new approach to tailoring, reviewing, questioning, matching against job descriptions, or personalizing for audiences is a new curator. Each tool type evolves independently. OCF stays small; downstream tooling can grow.

## Regional and Sensitive Fields

Some fields exist because the world isn't one country. Photo, date of birth, nationality, marital status, and gender are required on resumes in Germany, Japan, South Korea, and much of the Middle East and Latin America — but prohibited or discouraged in the US, UK, Canada, and Australia. Store them if they apply to you; curation tools include or exclude them based on the target region.

All of these fields default to private. You have to explicitly decide to share them.

## Accessibility and Language Variants

OCF does not specify how exported documents look, but downstream exporters should produce accessible outputs whenever possible: selectable text rather than image-only resumes, sensible heading order, readable contrast, meaningful link text, and alt text for images. Accessibility is part of whether an output is usable, not decoration.

The file-level `meta.language` records the main language of an OCF. Real careers often need more: translated resumes, localized title conventions, and bilingual public profiles. The recommended pattern is a translated sidecar file that uses `meta.language`, `meta.translatedFrom`, `meta.source.kind: "translated"`, and lineage fields to point back to the canonical source file. The invariant stays the same: translation changes presentation, not the underlying facts. See [language and translation guidance](language-and-translation.html) for the sidecar pattern.

## Federal Resumes: A Different World

If you've ever applied for a US government job through USAJobs, you know it's nothing like the private sector. A private-sector resume is 1–2 pages of highlights. A federal resume is 5–15 pages of *everything* — every duty, every project, every tool, hours per week, supervisor name and phone number, salary history, GS grades, occupational series codes. Leaving things out doesn't make you look concise; it makes you look unqualified. The HR specialist scoring your application can only credit what's on paper.

This is exactly why the master file approach matters. Your OCF master already contains everything — the detailed achievements, the hours-per-week, the supervisor contacts, the occupational codes, the compensation history. Private-sector curation strips most of it down to bullet points. Federal curation keeps more of it in, prepares it for USAJobs conventions, and includes the fields that federal HR requires: series and grade, hours per week, supervisor with contact info, salary, and detailed duty descriptions rather than punchy bullets.

Same master file. Radically different outputs. That's the point.

## Examples and Reference Materials

The guide explains the tradeoffs, but the repository also includes concrete starting points for people and tools:

- [schema-core.json](../schema-core.json): a generated strict projection of the full schema for first-pass authoring and context-constrained models.
- [schema.json](../schema.json): the full current schema.
- [OCF Schema Field Guide](schema-field-guide.md): exact field intent, variants, examples, and common pitfalls.
- [spec/implementer-quick-reference.html](implementer-quick-reference.html): compact field tiers, file roles, and minimal tool behavior for implementers.
- [prompts/README.md](../prompts/README.md): index of optional LLM, coaching, curation, and authoring prompts, including the boundary between schema facts, conventions, and advice.
- [prompts/authoring.md](../prompts/authoring.md): a longer prompt for building or improving a master OCF.
- [prompts/curation.md](../prompts/curation.md): guidance for filtering, questioning, ranking, improving, and preparing export-ready content.
- [prompts/profile-and-bio.md](../prompts/profile-and-bio.md): guidance for using reviewed career memory in LinkedIn profiles, website About pages, professional bios, speaker bios, and similar public self-description.
- [prompts/coaching.md](../prompts/coaching.md): guidance for helping users discover story, voice, goals, boundaries, and reflection from their OCF.
- [prompts/llm-operating.md](../prompts/llm-operating.md): recommended operating instructions for LLM-assisted OCF conversations.
- [spec/usage-patterns.html](usage-patterns.html): file-role and workflow patterns beyond the candidate-owned master.
- [mappings/index.html](../mappings/index.html): format mappings and integration notes for neighboring formats and tools.
- [spec/examples/maria-reyes/](examples/maria-reyes/): one career-memory file growing through repeated conversations.
- [spec/v0.3-planning.html](v0.3-planning.html): non-normative planning notes for likely next schema concepts.
- [spec/examples/maria-reyes/maria-reyes-revision-7.ocf.json](examples/maria-reyes/maria-reyes-revision-7.ocf.json): the complete OCF 0.3 reference file after Conversation Seven.
- [reference/](https://github.com/opencareerformat/opencareerformat/tree/main/reference): bare-bones importer, curator, exporter, validator, context, and CLI examples.

## Feedback and Suggestions

OCF should improve from real workflows, not only from abstract schema design. If you are using an LLM, editor, exporter, career coach, or hand-written file and you run into a missing capability, send that use case back to the project. You do not need to be a developer. A plain-language example is useful: "I wanted to store both my English and Spanish versions of the same achievement and have tools preserve both."

For ideas, missing capabilities, or "why can't OCF do this?" moments, use the suggestion form at [github.com/opencareerformat/opencareerformat/issues/new/choose](https://github.com/opencareerformat/opencareerformat/issues/new/choose). For open-ended questions, early ideas, or thanks, use [GitHub Discussions](https://github.com/opencareerformat/opencareerformat/discussions).

## Continue Into The OCF Schema Field Guide

This Design Guide explains OCF's concepts, boundaries, and major structures. For exact field shapes, conventions, examples, and common implementation mistakes, continue into the [OCF Schema Field Guide](schema-field-guide.md) and read it alongside the full [schema.json](../schema.json).
