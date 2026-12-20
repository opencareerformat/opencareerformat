# OCF Design Guide

When you look at your latest resume and compare it to one you wrote years ago, you'll see all the details you trimmed out over time.

> **You don't know today which part of your career will become relevant tomorrow. Nor do you know what parts of today you'll forget over time.**

Open Career Format (OCF) is a free, open, published file format (and associated scripts and LLM prompts) for preserving your career history, in your own words, with the detail, variations, and context that rarely survive successive rewrites of a resume.

Read on to understand the problem OCF addresses. To see how this works in practice, [follow the fictional Maria Reyes through several conversations using OCF](examples/maria-reyes/conversation.md). If you're building a tool, the [implementer reference](implementer-quick-reference.md) connects these design choices to the technical details inside the format.

## Five principles

**1. You are the authority on your own career.** Your OCF file belongs to you. You decide what to keep, what to change, what to share, and how you want to describe yourself. You know when something sounds like you.

**2. Preserve the richness of your career and experience.** Keep the stories, decisions, and evidence that give your experiences meaning, including the different ways you've described them in your own words.

**3. Make remembering easier.** Capture details while they're fresh. A few high-level notes may be enough to bring back an experience years later.

**4. Respect complexity.** The same job title can mean very different things at different companies. A simple question can have several accurate answers. Preserve the context needed to understand what you actually did and under what circumstances.

**5. Take your career history with you.** Years from now, you should be able to open your OCF with a different tool and still understand what you did, why you did it, and what you learned.

## Preserving more than fits on a resume

The gift of old resumes is that a younger version of you wrote down what mattered to you at that time. Those bullet points might remind you of work you've mostly forgotten, or prompt you to see that time in a new light with more experience.

Imagine finding this line on a resume you wrote in 2001.

> Coordinated the conversion of 12 branch offices to the new order-entry system.

A job description you read this morning calls for someone who can get frontline staff involved in testing new systems. You might have read right past that bullet. But in another version of your resume, you found a line about working with branch staff on the final tests. Now you remember why.

> We did the first two branches on a Friday night. Everything worked. Then on Monday morning the people who opened the branches couldn't sign in. We'd done all our testing with accounts that had access to everything. For the next ten branches I had the person who opened the branch run the last test with us, using their own account.

In 2001, getting twelve branches up and running was the accomplishment you wanted to highlight. Today, the part you want to talk about in an interview is how you changed the way you tested the system.

Which version would you keep?

In your OCF there's room for all of them. Choosing what to include in an application should never require deciding what to forget.

There's no single way to get started. Pick one experience, like managing a budget as treasurer of a neighborhood association. [Capture that memory](../prompts/capture.md) in a sentence or two.

If you're applying for a job, give an AI assistant the [OCF application prompt](../prompts/application-bootstrap.md), a job description you like, and any old resumes or excerpts you're comfortable sharing with that assistant. More data in your own words makes it easier to preserve your voice. Then let it start asking you questions.

### What you know today

Think about the job you have now. What do people come to you for? Who taught you how to do it? When did you last have to ask for help yourself?

The answers can change considerably between one annual review and the next, even if your title stays the same. In June, you handled every customer escalation for a team of three. By December, the same three people handled nearly all of them. Years from now, your resume might tell you how long you managed the team. What would remind you how you taught them to handle those calls?

Sometimes a sentence you write on the way home is enough.

> First time I sat through an entire customer call without saying a word. I nearly jumped in twice.

You may have no idea whether you'll ever use that story. You know why you wanted to remember it.

Other details are worth saving precisely because you could look them up so easily today. The dashboard gives you the quarterly numbers. Your compensation statement tells you what your bonus was and how it compared with your target. Once you leave the company, those details can be surprisingly hard to reconstruct.

Keep the figures, dates, and what you measured. If you remember your team doubling in size but can’t recall the exact headcount, keep what you remember.

## What you can do with your career history

### Choose what matters for a particular role

Choosing which experiences to draw on and how to describe them for a particular audience is what we mean by *curation*. You do it every time you tailor a resume, write a speaker bio, or decide which story to tell in an interview.

**The purpose of curation is to make the strongest honest case for the candidate, using their own words and background context, not to eliminate every difference between the candidate and the job description.**

Let the job description guide where you look. A good career outline can lead you to a relevant story even when the job title offers few clues.

Sometimes the most useful thing you discover is a question for the employer. “Experience managing managers” sounds straightforward. You may have started with a handful of direct reports and added team leads as the department grew. Is the employer looking for someone to help new leads make that transition, or someone to take over an established group of experienced managers?

You can explain what you did and ask what their managers need. That's a good start to an interview.

### Discover what you want next

Imagine turning down a job that requires travel, then getting excited about another one with just as much travel. A coach who remembers both conversations might ask what made the second opportunity different.

> In the first job I'd spend every Monday flying to headquarters to sit in meetings. In the second I'd be visiting customers to see how they were using the product. That's the part I miss.

“Willing to travel 40%” would lose the most useful thing you learned about yourself.

You might want to keep that answer in your own words. You might also be perfectly happy to have made a decision and move on. A conversation can be valuable even if you never change a word in your OCF.

### How OCF helps your AI assistant support you better

The more your AI assistant understands about your career, the better it can help you. An OCF gives it access to experiences you've stopped highlighting, explanations behind your accomplishments, and examples of how you describe your own work.

Your account can help the assistant distinguish what you did from what your team accomplished, recognize questions you've already answered, and respect corrections you've made. With tools that let it read selected parts of your OCF, it can explore a relevant experience without reading your entire career history each time.

When you share your OCF with a new AI assistant, it can benefit from explanations and corrections you've already made, even if it's never seen the original conversations.

### Pick up where you left off

Suppose you're working on your resume with an AI model. It suggests, “Empowered the team to resolve complex customer escalations independently.”

“That's accurate, but I'd never say it that way.”

How would you say it?

> I used to take over the call as soon as a customer got upset. Then I started asking my team to walk me through what they wanted to do before we got on the phone. Most of the time they already had it figured out.

One of OCF's strengths is preserving what came out of that exchange. Your words, your better explanation.

You can keep your account alongside the wording you choose for your resume, with a record of who wrote each version.

You can read your OCF file in a text editor. The [published schema](../schema.json) describes how the file is organized so developers can build new tools that work with it.

You can confirm what happened while still deciding whether a description is fair, whether it sounds like you, who may see it, and whether to use it for a particular application. Each decision stands on its own.

You decide what stays private and what to share. A coach might benefit from reading a reflection you'd leave out of a job application. Anyone who receives your full OCF file can read everything in it. See the [Visibility](schema-field-guide.md#visibility) section of the Schema Field Guide for more details about controlling who can see what and how you can filter exports from your OCF.

Your OCF reflects what you've chosen to preserve so far. You might add a note this afternoon or bring together what you've learned over forty conversations a year from now. Either way, the next time you sit down to write a resume, you have more to draw on than the last one you sent.

---

[Capture a memory](../prompts/capture.md) · [Take stock of your career](taking-stock.md) · [Explore the prompts](../prompts/README.md) · [Read the Schema Field Guide](schema-field-guide.md)
