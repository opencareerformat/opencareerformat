#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

const docs = [
  {
    source: "spec/design-guide.md",
    title: "OCF Design Guide",
    description: "Five principles for preserving your career history in your own words and taking it with you across tools.",
    layout: "design-guide",
  },
  {
    source: "spec/building-your-first-resume.md",
    title: "Building Your First Resume",
    description: "Discover experience from school or work and follow a nurse from her first conversation to a resume and a private OCF v0.3 file.",
  },
  {
    source: "spec/taking-stock.md",
    title: "Taking Stock of Your Career",
    description: "Keep a private record of your responsibilities, reviews, pay, and perspective at milestones using OCF v0.3.",
  },
  {
    source: "spec/context-profiles.md",
    layout: "anchored",
    title: "Selective Context Without Splitting the Master",
    description: "How local OCF context profiles can reduce model context while preserving the complete saved master.",
  },
  {
    source: "spec/usage-patterns.md",
    layout: "anchored",
    title: "OCF Usage Patterns",
    description: "File-role and workflow patterns for Open Career Format.",
  },
  {
    source: "spec/updating-an-ocf.md",
    layout: "anchored",
    title: "Propose And Apply An OCF Update",
    description: "Prepare reviewable targeted changes and apply accepted updates to a complete current OCF master.",
  },
  {
    source: "spec/implementer-quick-reference.md",
    layout: "anchored",
    title: "OCF Implementer Quick Reference",
    description: "A compact tool-builder view of Open Career Format.",
  },
  {
    source: "spec/semantic-integrity.md",
    title: "OCF Semantic Integrity Contract",
    description: "Whole-document ID and reference rules that complement the OCF JSON Schema.",
  },
  {
    source: "spec/language-and-translation.md",
    title: "OCF Language And Translation",
    description: "Guidance for translated OCF documentation and translated career-content sidecars.",
  },
  {
    source: "spec/ocf-vs-resume-linkedin.md",
    title: "OCF Vs Resumes, LinkedIn, And LLM Chats",
    description: "How Open Career Format relates to resumes, LinkedIn profiles, JSON Resume, and LLM resume workflows.",
  },
  {
    source: "spec/schema-field-guide.md",
    title: "OCF Schema Field Guide",
    description: "Detailed Open Career Format field guidance with conventions, examples, and common implementation pitfalls.",
    layout: "anchored",
  },
  {
    source: "spec/v0.3-planning.md",
    title: "OCF v0.3 Planning Notes",
    description: "Non-normative planning notes for likely next Open Career Format schema concepts.",
  },
  {
    source: "spec/v0.4-planning.md",
    layout: "anchored",
    title: "OCF v0.4 Planning Notes",
    description: "Four career preservation priorities, lessons from OCF v0.3, and tests for proposed schema changes.",
  },
  {
    source: "mappings/README.md",
    layout: "anchored",
    output: "mappings/index.html",
    title: "OCF Format Mappings",
    description: "Mappings between Open Career Format and related career, resume, and profile formats.",
  },
  {
    source: "skills/README.md",
    output: "skills/index.html",
    title: "OCF Skills",
    description: "Install Open Career Format skills in supported agent environments.",
  },
  {
    source: "mappings/career-ops-integration.md",
    title: "OCF And Career-Ops",
    description: "How Open Career Format and Career-Ops can work together while keeping career memory separate from job-search workflow state.",
  },
  {
    source: "spec/when-ocf-doesnt-fit.md",
    title: "OCF didn't capture my career very well",
    description: "Explain what got lost in an account of your work and share a fictional example if you choose.",
  },
  {
    source: "spec/examples/consulting-company.md",
    title: "I ran the department. My firm sent the invoices.",
    description: "A fictional OCF v0.3 modeling example about a consulting project and an interim executive appointment.",
  },
  {
    source: "spec/examples/emergency-services.md",
    title: "I still volunteer. I stopped taking ambulance shifts years ago.",
    description: "A fictional OCF v0.3 modeling example about nursing, volunteer service, credentials and board membership.",
  },
  {
    source: "spec/examples/README.md",
    output: "spec/examples/index.html",
    title: "OCF Example Files",
    description: "Canonical example Open Career Format files used by validators and tool authors.",
  },
  {
    source: "spec/examples/maria-reyes/conversation.md",
    output: "spec/examples/maria-reyes/index.html",
    title: "Maria Reyes: OCF in Practice",
    description: "A complete fictional example showing an OCF grow, improve, and become more useful across repeated career conversations.",
    layout: "conversation",
  },
  {
    source: "spec/examples/maria-reyes/inside-the-ocf.md",
    title: "Inside Maria's OCF: From Conversation to JSON",
    description: "How the Maria Reyes conversations become structured, reusable Open Career Format career memory.",
    layout: "anchored",
  },
];

const redirects = [
  { output: "spec/guide.html", target: "spec/design-guide.html", title: "OCF Design Guide" },
  { output: "spec/schema-commentary.html", target: "spec/schema-field-guide.html", title: "OCF Schema Field Guide" },
  {
    output: "spec/examples/maria-reyes/implementation-details.html",
    target: "spec/examples/maria-reyes/inside-the-ocf.html",
    title: "Inside Maria's OCF",
  },
];

const generatedBySource = new Map(
  docs.map((doc) => [
    normalize(doc.source),
    normalize(doc.output || doc.source.replace(/\.md$/, ".html")),
  ]),
);

for (const doc of docs) {
  const sourcePath = path.join(root, doc.source);
  const outputRel = doc.output || doc.source.replace(/\.md$/, ".html");
  const outputPath = path.join(root, outputRel);
  const markdown = fs.readFileSync(sourcePath, "utf8");
  const html = renderPage(doc, outputRel, markdown);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html);
  console.log(`${doc.source} -> ${outputRel}`);
}

for (const redirect of redirects) {
  const outputPath = path.join(root, redirect.output);
  fs.writeFileSync(outputPath, renderRedirect(redirect));
  console.log(`${redirect.output} -> ${redirect.target} (redirect)`);
}

function renderPage(doc, outputRel, markdown) {
  const outputDir = path.dirname(outputRel);
  const toRoot = relativeHref(outputDir, ".");
  const logoHref = relativeHref(outputDir, "spec/assets/ocf-logo.png");
  const sourceHref = relativeHref(outputDir, doc.source);
  const sourceSummary = `Readable HTML version. <a href="${sourceHref}">View the Markdown source</a>.`;
  const canonical = `https://opencareerformat.org/${outputRel}`;
  const alternateLinks = (doc.alternates || [])
    .map((alternate) => `<link rel="alternate" hreflang="${escapeHtml(alternate.lang)}" href="${escapeHtml(alternate.href)}">`)
    .join("\n");
  const renderedMarkdown = markdown.replace(
    /<!-- markdown-only:start -->[\s\S]*?<!-- markdown-only:end -->\s*/g,
    "",
  ).replace(/^<!--\s*canonical-subset:.*?-->\s*$/gm, "");
  const hasOcfLoop = renderedMarkdown.includes("<!-- OCF_LOOP -->");
  const content = markdownToHtml(renderedMarkdown, doc.source, doc.layout)
    .replace("<p>&lt;!-- OCF_LOOP --&gt;</p>", hasOcfLoop ? renderOcfLoop() : "");
  const conversationStyles = doc.layout === "conversation" ? `  .layout-conversation {
    background: #ffffff;
    max-width: 920px;
  }
  .conversation-turn {
    border-radius: 8px;
    color: var(--fg);
    padding: 1rem 1.15rem;
  }
  .conversation-turn > :last-child {
    margin-bottom: 0;
  }
  .conversation-turn > p:first-child strong:first-child {
    display: block;
    font-size: 0.82rem;
    letter-spacing: 0;
    margin-bottom: 0.45rem;
    text-transform: uppercase;
  }
  .user-turn {
    background: #f7f3ed;
    border-left: 4px solid #c8a46b;
    margin-left: auto;
    max-width: 88%;
  }
  .assistant-turn {
    background: #f0f6f9;
    border-left: 4px solid #6f9eb7;
    margin-right: auto;
    max-width: 100%;
  }
  .user-turn > p:first-child strong:first-child {
    color: #76501f;
  }
  .assistant-turn > p:first-child strong:first-child {
    color: #235f7a;
  }
  .user-turn > p:last-child a {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 999px;
    display: inline-block;
    margin: 0.35rem 0.35rem 0 0;
    padding: 0.28rem 0.7rem;
    text-decoration: none;
  }
  .assistant-turn h2,
  .assistant-turn h3 {
    border-top: 0;
    margin-top: 1.25rem;
    padding-top: 0;
  }
  .assistant-turn h2:first-child,
  .assistant-turn h3:first-child {
    margin-top: 0;
  }
` : "";
  const loopStyles = hasOcfLoop ? `  .ocf-loop {
    margin: 1.5rem 0;
  }
  .loop-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 72px minmax(0, 1fr);
    align-items: stretch;
  }
  .loop-phase {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .loop-phase h3 {
    border-top: 0;
    margin: 0 0 0.75rem;
    padding: 0 0 0.5rem;
    border-bottom: 3px solid currentColor;
    font-size: 1rem;
  }
  .loop-phase.first h3 { color: #c2410c; }
  .loop-phase.later h3 { color: #1d4ed8; }
  .loop-node {
    min-height: 84px;
    padding: 0.75rem;
    border: 1px solid var(--border);
    background: var(--card-bg);
    text-align: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .loop-node strong {
    display: block;
    margin-bottom: 0.2rem;
  }
  .loop-node small {
    display: block;
    margin-top: 0.35rem;
    color: var(--muted);
    line-height: 1.4;
  }
  .loop-node.result { border-width: 2px; }
  .loop-phase.first .loop-node.result { border-color: #ea580c; }
  .loop-phase.later .loop-node.result { border-color: #2563eb; }
  .loop-arrow {
    height: 28px;
    color: var(--muted);
    font-size: 1.25rem;
    line-height: 28px;
    text-align: center;
  }
  .loop-bridge {
    align-self: center;
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
  }
  .loop-bridge .desktop-arrow {
    display: block;
    color: var(--accent);
    font-size: 2rem;
    line-height: 1;
  }
  .loop-bridge .mobile-arrow { display: none; }
  .loop-return {
    margin-top: 0.75rem;
    padding: 0.65rem 0.75rem;
    background: var(--accent-light);
    color: #1e3a8a;
    font-size: 0.9rem;
    font-weight: 700;
    text-align: center;
  }
  .ocf-loop figcaption {
    color: var(--muted);
    font-size: 0.85rem;
    margin-top: 0.5rem;
    text-align: center;
  }
  @media (max-width: 600px) {
    .loop-grid { grid-template-columns: 1fr; }
    .loop-bridge {
      padding: 0.75rem 0;
      font-size: 0.85rem;
    }
    .loop-bridge .desktop-arrow { display: none; }
    .loop-bridge .mobile-arrow {
      display: block;
      color: var(--accent);
      font-size: 1.75rem;
      line-height: 1;
    }
    .loop-phase.later h3 { margin-top: 0; }
  }
` : "";

  return `<!DOCTYPE html>
<html lang="${escapeHtml(doc.lang || "en")}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(doc.title)} — Open Career Format</title>
<meta name="description" content="${escapeHtml(doc.description)}">
<link rel="canonical" href="${canonical}">
${alternateLinks ? `${alternateLinks}\n` : ""}<link rel="icon" type="image/png" href="${logoHref}">
<meta property="og:type" content="article">
<meta property="og:title" content="${escapeHtml(doc.title)}">
<meta property="og:description" content="${escapeHtml(doc.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://opencareerformat.org/spec/assets/ocf-logo.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escapeHtml(doc.title)}">
<meta name="twitter:description" content="${escapeHtml(doc.description)}">
<meta name="twitter:image" content="https://opencareerformat.org/spec/assets/ocf-logo.png">
<script type="application/ld+json">
${JSON.stringify(
  {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: doc.title,
    name: doc.title,
    url: canonical,
    description: doc.description,
    inLanguage: doc.lang || "en",
    isPartOf: {
      "@type": "WebSite",
      "@id": "https://opencareerformat.org/#website",
      name: "Open Career Format",
      url: "https://opencareerformat.org/",
    },
    about: {
      "@type": "CreativeWork",
      "@id": "https://opencareerformat.org/#spec",
      name: "Open Career Format",
      alternateName: "OCF",
      url: "https://opencareerformat.org/",
    },
    license: "https://creativecommons.org/licenses/by/4.0/",
  },
  null,
  2,
)}
</script>
<style>
  :root {
    --bg: #fafaf9;
    --fg: #1c1917;
    --muted: #57534e;
    --accent: #2563eb;
    --accent-light: #dbeafe;
    --border: #d6d3d1;
    --code-bg: #f5f5f4;
    --card-bg: #ffffff;
  }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    background: var(--bg);
    color: var(--fg);
    line-height: 1.7;
    max-width: 780px;
    margin: 0 auto;
    padding: 2.5rem 1.5rem 5rem;
  }
  .site-header {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    margin-bottom: 2rem;
  }
  .site-header img {
    width: 48px;
    height: 48px;
    border-radius: 10px;
  }
  .site-header a {
    color: var(--fg);
    text-decoration: none;
    font-weight: 700;
  }
  .doc-meta {
    color: var(--muted);
    font-size: 0.94rem;
    margin-bottom: 2rem;
  }
  h1 {
    font-size: 2.05rem;
    line-height: 1.2;
    margin: 0 0 0.75rem;
  }
  h2 {
    font-size: 1.45rem;
    line-height: 1.25;
    margin: 2.25rem 0 0.75rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
  }
  h3 {
    font-size: 1.1rem;
    margin: 1.5rem 0 0.5rem;
  }
  h4 {
    font-size: 1rem;
    margin: 1.25rem 0 0.5rem;
  }
  p, ul, ol, table, pre, blockquote {
    margin: 0 0 1rem;
  }
  ul, ol {
    padding-left: 1.4rem;
  }
  li + li {
    margin-top: 0.25rem;
  }
  a {
    color: var(--accent);
  }
  code {
    background: var(--code-bg);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 0.1rem 0.25rem;
    font-size: 0.92em;
  }
  pre {
    overflow-x: auto;
    background: #1c1917;
    color: #fafaf9;
    border-radius: 8px;
    padding: 1rem;
  }
  pre code {
    background: transparent;
    border: 0;
    color: inherit;
    padding: 0;
  }
  blockquote {
    border-left: 4px solid var(--accent-light);
    color: var(--muted);
    padding-left: 1rem;
  }
${conversationStyles}${loopStyles}  table {
    width: 100%;
    border-collapse: collapse;
    display: block;
    overflow-x: auto;
  }
  th, td {
    border: 1px solid var(--border);
    padding: 0.55rem 0.7rem;
    vertical-align: top;
    text-align: left;
  }
  th {
    background: var(--card-bg);
  }
  hr {
    border: 0;
    border-top: 1px solid var(--border);
    margin: 2rem 0;
  }
  .source-link {
    border-top: 1px solid var(--border);
    margin-top: 3rem;
    padding-top: 1rem;
    color: var(--muted);
    font-size: 0.94rem;
  }
</style>
</head>
<body${doc.layout === "conversation" ? ' class="layout-conversation"' : ""}>
<header class="site-header">
  <a href="${toRoot}"><img src="${logoHref}" alt="Open Career Format logo"></a>
  <a href="${toRoot}">Open Career Format</a>
</header>
<main>
<p class="doc-meta">${sourceSummary}</p>
${content}
</main>
<footer class="source-link">
  <p>This page is generated from <a href="${sourceHref}"><code>${escapeHtml(doc.source)}</code></a>.</p>
</footer>
</body>
</html>
`;
}

function renderRedirect({ output, target, title }) {
  const href = relativeHref(path.dirname(output), target);
  const canonical = `https://opencareerformat.org/${target}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="refresh" content="0; url=${escapeHtml(href)}">
<link rel="canonical" href="${escapeHtml(canonical)}">
<title>${escapeHtml(title)} — Open Career Format</title>
</head>
<body>
<p>This page has moved to <a href="${escapeHtml(href)}">${escapeHtml(title)}</a>.</p>
</body>
</html>
`;
}

function renderOcfLoop() {
  return `<figure class="ocf-loop" aria-labelledby="ocf-loop-caption">
  <div class="loop-grid">
    <section class="loop-phase first" aria-labelledby="first-conversation-title">
      <h3 id="first-conversation-title">First conversation: build your career memory</h3>
      <div class="loop-node"><strong>What you bring</strong>Old resumes, cover letters, notes, and conversations</div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node"><strong>Your conversation with an LLM</strong><small>Guided by the OCF schema, skills, and prompts</small></div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node"><strong>You review every word</strong></div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node result"><strong>Your OCF file</strong>Reusable career memory you own</div>
    </section>
    <div class="loop-bridge" aria-label="Use the OCF file in a later conversation">
      <span class="desktop-arrow" aria-hidden="true">→</span>
      <span class="mobile-arrow" aria-hidden="true">↓</span>
      Next time
    </div>
    <section class="loop-phase later" aria-labelledby="later-conversations-title">
      <h3 id="later-conversations-title">Later conversations: use and improve it</h3>
      <div class="loop-node"><strong>What you bring</strong>Your OCF file plus a job description or goal</div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node"><strong>Your conversation with an LLM</strong><small>Guided by the OCF schema, skills, and prompts</small></div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node"><strong>You review every word</strong></div>
      <div class="loop-arrow" aria-hidden="true">↓</div>
      <div class="loop-node result"><strong>Your targeted output</strong>Resume, cover letter, profile, interview material, or another view</div>
      <div class="loop-return">↺ Approved updates improve the same OCF file</div>
    </section>
  </div>
  <figcaption id="ocf-loop-caption">Tools change and improve. Your OCF file carries your reviewed career memory between them, and each conversation can make it more useful.</figcaption>
</figure>`;
}

function markdownToHtml(markdown, sourceRel, layout) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const headingIds = new Map();
  const hasHeadingAnchors = ["conversation", "anchored", "design-guide"].includes(layout);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = line.match(/^```([A-Za-z0-9_-]*)\s*$/);
    if (fence) {
      const lang = fence[1] ? ` class="language-${escapeHtml(fence[1])}"` : "";
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        code.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      out.push(`<pre><code${lang}>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const baseId = headingId(heading[2]);
      const seen = headingIds.get(baseId) || 0;
      const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;
      headingIds.set(baseId, seen + 1);
      const idAttribute = hasHeadingAnchors ? ` id="${id}"` : "";
      out.push(`<h${level}${idAttribute}>${inline(heading[2], sourceRel)}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      out.push("<hr>");
      i += 1;
      continue;
    }

    if (isTableStart(lines, i)) {
      const tableLines = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) {
        tableLines.push(lines[i]);
        i += 1;
      }
      out.push(renderTable(tableLines, sourceRel));
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      const firstContentLine = quote.find((item) => item.trim()) || "";
      const speaker = layout === "conversation"
        ? firstContentLine.match(/^\*\*(Maria|Assistant):\*\*/)
        : null;
      const quoteClass = speaker
        ? ` class="conversation-turn ${speaker[1] === "Maria" ? "user-turn" : "assistant-turn"}"`
        : "";
      out.push(`<blockquote${quoteClass}>${markdownToHtml(quote.join("\n"), sourceRel, layout)}</blockquote>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      out.push(`<ul>\n${items.map((item) => `<li>${inline(item, sourceRel)}</li>`).join("\n")}\n</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      out.push(`<ol>\n${items.map((item) => `<li>${inline(item, sourceRel)}</li>`).join("\n")}\n</ol>`);
      continue;
    }

    const para = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].match(/^```/) &&
      !lines[i].match(/^(#{1,6})\s+/) &&
      !isTableStart(lines, i) &&
      !lines[i].match(/^>\s?/) &&
      !lines[i].match(/^\s*[-*]\s+/) &&
      !lines[i].match(/^\s*\d+\.\s+/)
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${inline(para.join(" "), sourceRel)}</p>`);
  }

  return out.join("\n\n");
}

function renderTable(lines, sourceRel) {
  const rows = lines
    .filter((line, index) => index !== 1)
    .map((line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()));

  const head = rows[0] || [];
  const body = rows.slice(1);
  return `<table>
<thead><tr>${head.map((cell) => `<th>${inline(cell, sourceRel)}</th>`).join("")}</tr></thead>
<tbody>
${body.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell, sourceRel)}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table>`;
}

function headingId(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function isTableStart(lines, index) {
  return (
    index + 1 < lines.length &&
    /^\|.*\|\s*$/.test(lines[index]) &&
    /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[index + 1])
  );
}

function inline(value, sourceRel) {
  const tokens = [];
  let text = value.replace(/`([^`]+)`/g, (_, code) => {
    const token = `\u0000${tokens.length}\u0000`;
    tokens.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  text = escapeHtml(text);

  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, href) => {
    return `<img src="${escapeHtml(rewriteHref(href, sourceRel))}" alt="${alt}">`;
  });

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const download = label.startsWith("Download ") && href.endsWith(".ocf.json") ? " download" : "";
    return `<a href="${escapeHtml(rewriteHref(href, sourceRel))}"${download}>${label}</a>`;
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  for (let index = 0; index < tokens.length; index += 1) {
    text = text.replace(`\u0000${index}\u0000`, tokens[index]);
  }

  return text;
}

function rewriteHref(href, sourceRel) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("#")) {
    return href;
  }
  const [pathPart, anchor = ""] = href.split("#");
  if (!pathPart.endsWith(".md")) {
    return href;
  }

  const sourceDir = path.dirname(sourceRel);
  const target = normalize(path.join(sourceDir, pathPart));
  const generatedTarget = generatedBySource.get(target);
  if (!generatedTarget) {
    return href;
  }

  const outputRel = generatedBySource.get(normalize(sourceRel));
  const outputDir = path.dirname(outputRel);
  const rewritten = relativeHref(outputDir, generatedTarget);
  return anchor ? `${rewritten}#${anchor}` : rewritten;
}

function relativeHref(fromDir, toRel) {
  let rel = path.relative(fromDir, toRel).replace(/\\/g, "/");
  if (!rel || rel === "") return ".";
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel;
}

function normalize(value) {
  return value.replace(/\\/g, "/").replace(/^\.\//, "");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
