/* SlopRadar Core Analysis Engine v1.1 (100% local, zero external API calls)
 * Paragraph-level AI prose scoring + Vibe-coded DOM fingerprints + SEO E-E-A-T checks.
 */
(function (root) {
  const CLICHE_PHRASES = [
    // English LLM clichés
    { phrase: "in today's fast-paced", weight: 3 },
    { phrase: "in the ever-evolving", weight: 3 },
    { phrase: "it's worth noting", weight: 2.5 },
    { phrase: "at the end of the day", weight: 2 },
    { phrase: "stands as a testament", weight: 3.5 },
    { phrase: "testament to", weight: 2.5 },
    { phrase: "delve into", weight: 3.5 },
    { phrase: "delve", weight: 3 },
    { phrase: "tapestry", weight: 3.5 },
    { phrase: "realm of", weight: 2.5 },
    { phrase: "game-changer", weight: 2.5 },
    { phrase: "game changer", weight: 2.5 },
    { phrase: "cutting-edge", weight: 2 },
    { phrase: "seamless", weight: 1.8 },
    { phrase: "seamlessly", weight: 2 },
    { phrase: "elevate your", weight: 2.5 },
    { phrase: "elevate", weight: 1.8 },
    { phrase: "unlock the full potential", weight: 3.5 },
    { phrase: "unlock your", weight: 2.2 },
    { phrase: "unleash", weight: 2.2 },
    { phrase: "supercharge", weight: 2.2 },
    { phrase: "revolutionize", weight: 2.2 },
    { phrase: "transformative", weight: 2 },
    { phrase: "reimagine", weight: 2 },
    { phrase: "empower", weight: 1.6 },
    { phrase: "empowering", weight: 1.8 },
    { phrase: "streamline", weight: 1.6 },
    { phrase: "leverage", weight: 1.5 },
    { phrase: "robust", weight: 1.5 },
    { phrase: "holistic", weight: 2.2 },
    { phrase: "bespoke", weight: 2 },
    { phrase: "pivotal", weight: 2 },
    { phrase: "foster", weight: 1.6 },
    { phrase: "meticulous", weight: 2 },
    { phrase: "meticulously", weight: 2.2 },
    { phrase: "comprehensive suite", weight: 2.5 },
    { phrase: "navigating the", weight: 2 },
    { phrase: "whether you're a", weight: 2.2 },
    { phrase: "dive into", weight: 2 },
    { phrase: "vibrant", weight: 1.5 },
    { phrase: "synergy", weight: 2.2 },
    { phrase: "paradigm shift", weight: 2.8 },
    { phrase: "next-generation", weight: 1.8 },
    { phrase: "effortlessly", weight: 1.8 },
    { phrase: "crafted with precision", weight: 3 },
    { phrase: "tailored to your needs", weight: 2.2 },
    { phrase: "to the next level", weight: 2.2 },
    { phrase: "all-in-one platform", weight: 2 },
    { phrase: "built for the future", weight: 2.2 },
    { phrase: "plays a crucial role", weight: 2.5 },
    { phrase: "serves as a", weight: 2 },
    { phrase: "highlights the importance of", weight: 2.5 },
    { phrase: "a beacon of", weight: 3 },
    { phrase: "paves the way for", weight: 2.5 },
    { phrase: "let's dive in", weight: 2.5 },
    { phrase: "furthermore", weight: 1.4 },
    { phrase: "moreover", weight: 1.4 },
    // Latvian LLM clichés
    { phrase: "mūsdienu strauji mainīgajā", weight: 3.5 },
    { phrase: "pacelt jaunā līmenī", weight: 2.8 },
    { phrase: "visaptverošs risinājums", weight: 2.5 },
    { phrase: "nevainojami", weight: 1.8 },
    { phrase: "spēlē izšķirošu lomu", weight: 2.8 },
    { phrase: "atklājiet pilnu potenciālu", weight: 3.2 },
  ];

  const NEGATIVE_PARALLELISM_RE = /\b(?:it'?s|is|are|was|were)\s+not\s+(?:just|only|merely)\s+[^.!?\n]{3,60}?(?:,|—|;|–|\.)\s*(?:it'?s|but\s+(?:also\s+)?)/gi;
  const CHATBOT_LEAK_RE = /\b(?:as an ai language model|as an ai,|sure,?\s+here(?:'s| is)|i hope this helps!|certainly!\s+here)\b|\*\*[A-Za-z0-9][^*]{2,40}\*\*/gi;
  const TRIAD_RE = /\b([a-z]{4,16}),\s+([a-z]{4,16}),?\s+and\s+([a-z]{4,16})\b/gi;

  const BUILDER_MARKERS = [
    { pattern: /\.lovable\.app|gptengineer/i, label: "Lovable / GPT Engineer generated app" },
    { pattern: /bolt\.new\/~|stackblitz\.com\/edit/i, label: "Bolt.new / StackBlitz template marker" },
    { pattern: /v0-user-assets|\.v0\.dev/i, label: "Vercel v0 generated asset marker" },
    { pattern: /\.replit\.app|\.repl\.co/i, label: "Replit generated template marker" },
    { pattern: /framer\.website|framerusercontent/i, label: "Framer template runtime" },
  ];

  const DEFAULT_TITLES = [
    /^vite\s*\+\s*react/i,
    /^create next app$/i,
    /^react app$/i,
    /^vite app$/i,
    /^nuxt app$/i,
    /^document$/i,
    /^my app$/i,
    /^untitled/i,
  ];

  const PLACEHOLDER_PATTERNS = [
    { pattern: /\blorem ipsum\b/i, label: "Lorem ipsum placeholder text" },
    { pattern: /\bacme\s+(corp|inc|co)\b/i, label: "Acme Corp placeholder brand" },
    { pattern: /\b(john|jane)\s+doe\b/i, label: "John/Jane Doe placeholder name" },
    { pattern: /\b(sarah\s+chen|alex\s+rivera|marcus\s+vance|elena\s+rostova|techflow|cloudscale|novasync)\b/i, label: "LLM-invented stock persona/brand name" },
    { pattern: /example\.com|yourcompany\.com|hello@example/i, label: "Unedited example.com placeholder" },
    { pattern: /trusted by\s+(10,000|100,000|50,000|1,000)\+?\s+(teams|companies|developers|users)/i, label: "Generic 'Trusted by 10,000+ teams' banner" },
  ];

  const EMOJI_HEADING_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function scoreParagraph(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    if (wordCount < 10) return { text: clean, wordCount, score: 0, flagged: false, reasons: [] };

    const lower = clean.toLowerCase();
    let pts = 0;
    const reasons = [];
    const matched = [];

    for (const item of CLICHE_PHRASES) {
      const re = new RegExp(`\\b${escapeRegex(item.phrase)}\\b`, "i");
      if (re.test(lower)) {
        pts += item.weight * 8;
        matched.push(item.phrase);
      }
    }
    if (matched.length > 0) {
      reasons.push(`clichés: ${matched.slice(0, 3).join(", ")}`);
    }

    const emDashes = (clean.match(/—/g) || []).length;
    if (emDashes >= 2 || (emDashes >= 1 && wordCount <= 35)) {
      pts += emDashes * 14;
      reasons.push(`${emDashes} em-dash${emDashes === 1 ? "" : "es"}`);
    }

    if (NEGATIVE_PARALLELISM_RE.test(clean)) {
      NEGATIVE_PARALLELISM_RE.lastIndex = 0;
      pts += 24;
      reasons.push('"not just X, it\'s Y" framing');
    }

    if (CHATBOT_LEAK_RE.test(clean)) {
      CHATBOT_LEAK_RE.lastIndex = 0;
      pts += 45;
      reasons.push("chatbot/markdown leak");
    }

    const triads = (clean.match(TRIAD_RE) || []).length;
    if (triads >= 2) {
      pts += triads * 8;
      reasons.push(`${triads} rule-of-three triads`);
    }

    const score = Math.min(100, Math.round(pts));
    return {
      text: clean.slice(0, 140),
      wordCount,
      score,
      flagged: score >= 35,
      reasons,
    };
  }

  function analyzeSnapshot(snapshot) {
    const title = String(snapshot.title || "").trim();
    const url = String(snapshot.url || "");
    const text = String(snapshot.text || "").replace(/\s+/g, " ").trim();
    const htmlSample = String(snapshot.htmlSample || "");
    const headings = Array.isArray(snapshot.headings) ? snapshot.headings : [];
    const links = Array.isArray(snapshot.links) ? snapshot.links : [];
    const rawParagraphs = Array.isArray(snapshot.paragraphs) ? snapshot.paragraphs : [];
    const meta = snapshot.meta || {};
    const uiSignals = snapshot.uiSignals || {};

    const isLegalPage = /\/(privacy|terms|legal|tos|cookie|imprint|gdpr|license)\b/i.test(url);
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const findings = [];

    // Paragraph-level scoring
    const paraList = rawParagraphs.length > 0
      ? rawParagraphs
      : text.split(/\n{2,}/).filter((p) => p.trim().split(/\s+/).length >= 10);
    const scoredParagraphs = paraList
      .map((p, idx) => ({ index: idx, ...scoreParagraph(p) }))
      .filter((p) => p.wordCount >= 10);
    const flaggedParagraphs = scoredParagraphs.filter((p) => p.flagged);
    const aiParagraphPct = scoredParagraphs.length > 0
      ? Math.round((flaggedParagraphs.length / scoredParagraphs.length) * 100)
      : 0;

    // -----------------------------------------------------------------------
    // PILLAR 1: AI COPY & WRITING SLOP (max 45 pts)
    // -----------------------------------------------------------------------
    let copyScore = 0;
    const lowerText = text.toLowerCase();
    const matchedCliches = [];
    let weightedClicheHits = 0;

    for (const item of CLICHE_PHRASES) {
      const re = new RegExp(`\\b${escapeRegex(item.phrase)}\\b`, "gi");
      const matches = lowerText.match(re);
      if (matches && matches.length > 0) {
        matchedCliches.push({ phrase: item.phrase, count: matches.length, weight: item.weight });
        weightedClicheHits += Math.min(matches.length, 4) * item.weight;
      }
    }
    matchedCliches.sort((a, b) => b.count * b.weight - a.count * a.weight);

    const clichePer500 = wordCount >= 40 ? (weightedClicheHits / Math.max(wordCount, 120)) * 500 : weightedClicheHits;
    const clichePoints = Math.min(18, Math.round(clichePer500 * 1.35));
    if (clichePoints > 0 && matchedCliches.length > 0) {
      copyScore += clichePoints;
      const topList = matchedCliches.slice(0, 6).map((m) => `"${m.phrase}" (${m.count}x)`).join(", ");
      findings.push({
        category: "Copy Slop",
        severity: clichePoints >= 12 ? "high" : clichePoints >= 6 ? "med" : "low",
        points: clichePoints,
        title: `${matchedCliches.length} AI cliché patterns detected`,
        detail: `Top matches: ${topList}`,
        matches: matchedCliches.slice(0, 12).map((m) => m.phrase),
      });
    }

    // Paragraph-level concentration signal
    if (scoredParagraphs.length >= 2 && flaggedParagraphs.length >= 2 && aiParagraphPct >= 35) {
      const pts = Math.min(10, Math.round((aiParagraphPct / 100) * 10));
      copyScore += pts;
      findings.push({
        category: "Copy Slop",
        severity: aiParagraphPct >= 65 ? "high" : "med",
        points: pts,
        title: `${flaggedParagraphs.length} of ${scoredParagraphs.length} paragraphs read like AI (${aiParagraphPct}%)`,
        detail: `Example: "${flaggedParagraphs[0].text.slice(0, 95)}..."`,
      });
    }

    // Em-dash density
    const emDashCount = (text.match(/—/g) || []).length;
    const emDashPer500 = wordCount >= 60 ? (emDashCount / wordCount) * 500 : emDashCount;
    if (emDashCount >= 3 && emDashPer500 >= 2.2) {
      const pts = Math.min(9, Math.round(emDashPer500 * 1.5));
      copyScore += pts;
      findings.push({
        category: "Copy Slop",
        severity: pts >= 7 ? "high" : "med",
        points: pts,
        title: `Heavy em-dash overuse (${emDashCount} found)`,
        detail: `${emDashPer500.toFixed(1)} em-dashes per 500 words (classic LLM punctuation tell).`,
      });
    }

    // Binary contrast / negative parallelism ("It's not just X — it's Y")
    const contrastMatches = text.match(NEGATIVE_PARALLELISM_RE) || [];
    if (contrastMatches.length > 0) {
      const pts = Math.min(8, contrastMatches.length * 4);
      copyScore += pts;
      findings.push({
        category: "Copy Slop",
        severity: pts >= 6 ? "high" : "med",
        points: pts,
        title: `"Not just X, it's Y" AI contrast framing (${contrastMatches.length}x)`,
        detail: `Example: "${contrastMatches[0].trim().slice(0, 80)}"`,
      });
    }

    // Chatbot prompt leakage / raw unrendered markdown
    const leakMatches = text.match(CHATBOT_LEAK_RE) || [];
    if (leakMatches.length > 0) {
      const pts = Math.min(12, leakMatches.length * 8);
      copyScore += pts;
      findings.push({
        category: "Copy Slop",
        severity: "high",
        points: pts,
        title: `Chatbot / raw Markdown leakage (${leakMatches.length}x)`,
        detail: `Found unedited AI output artifact: "${leakMatches[0].trim().slice(0, 60)}"`,
      });
    }

    // Sentence length uniformity (low burstiness) — skipped on short (<80w) & legal pages
    const sentences = text
      .split(/[.!?]+/)
      .map((s) => s.trim().split(/\s+/).filter(Boolean).length)
      .filter((len) => len >= 4 && len <= 65);
    let burstinessCV = null;
    if (!isLegalPage && wordCount >= 80 && sentences.length >= 8) {
      const mean = sentences.reduce((a, b) => a + b, 0) / sentences.length;
      const variance = sentences.reduce((acc, len) => acc + Math.pow(len - mean, 2), 0) / sentences.length;
      const std = Math.sqrt(variance);
      burstinessCV = mean > 0 ? std / mean : null;
      if (burstinessCV !== null && burstinessCV < 0.35 && mean >= 11) {
        const pts = burstinessCV < 0.25 ? 8 : 4;
        copyScore += pts;
        findings.push({
          category: "Copy Slop",
          severity: pts >= 7 ? "high" : "med",
          points: pts,
          title: `Uniform robotic sentence rhythm (CV ${burstinessCV.toFixed(2)})`,
          detail: `${sentences.length} sentences average ${mean.toFixed(1)} words with unusually flat length variation.`,
        });
      }
    }

    // Repetitive "Bold Lead: explanation" bullet lists
    const boldBullets = Number(uiSignals.boldLeadBullets || 0);
    if (boldBullets >= 4) {
      const pts = Math.min(6, Math.round((boldBullets - 2) * 1.2));
      copyScore += pts;
      findings.push({
        category: "Copy Slop",
        severity: pts >= 5 ? "med" : "low",
        points: pts,
        title: `Repetitive bold-lead bullet pattern (${boldBullets} items)`,
        detail: `Repeated "Bold Label: sentence" list formatting typical of unedited LLM output.`,
      });
    }

    copyScore = Math.min(45, copyScore);

    // -----------------------------------------------------------------------
    // PILLAR 2: AI-BUILT / VIBE-CODED TEMPLATE FINGERPRINTS (max 35 pts)
    // -----------------------------------------------------------------------
    let buildScore = 0;

    const builderHits = [];
    for (const marker of BUILDER_MARKERS) {
      if (marker.pattern.test(url) || marker.pattern.test(htmlSample) || marker.pattern.test(meta.generator || "")) {
        builderHits.push(marker.label);
      }
    }
    if (builderHits.length > 0) {
      const pts = Math.min(12, builderHits.length * 8);
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: "high",
        points: pts,
        title: `AI app builder / template fingerprint`,
        detail: builderHits.join("; "),
      });
    }

    if (title && DEFAULT_TITLES.some((re) => re.test(title))) {
      buildScore += 8;
      findings.push({
        category: "Build Slop",
        severity: "high",
        points: 8,
        title: `Unedited starter <title>: "${title}"`,
        detail: `Default framework title was never customized before publishing.`,
      });
    }

    const placeholderHits = [];
    for (const p of PLACEHOLDER_PATTERNS) {
      if (p.pattern.test(text) || p.pattern.test(htmlSample)) {
        placeholderHits.push(p.label);
      }
    }
    if (placeholderHits.length > 0) {
      const pts = Math.min(12, placeholderHits.length * 6);
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: "high",
        points: pts,
        title: `Placeholder content left in production`,
        detail: placeholderHits.join("; "),
      });
    }

    const totalLinks = links.length;
    const deadLinks = links.filter((l) => {
      const h = String(l.href || "").trim();
      return h === "#" || h === "" || h.toLowerCase().startsWith("javascript:void");
    });
    if (deadLinks.length >= 3 && (totalLinks === 0 || deadLinks.length / totalLinks >= 0.12)) {
      const pts = Math.min(8, Math.round(deadLinks.length * 1.1));
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: pts >= 6 ? "high" : "med",
        points: pts,
        title: `${deadLinks.length} dead placeholder links (href="#")`,
        detail: `Unwired navigation or CTA links are a hallmark of rushed AI-generated builds.`,
      });
    }

    const emojiHeadings = headings.filter((h) => EMOJI_HEADING_RE.test(h));
    if (emojiHeadings.length >= 2) {
      const pts = Math.min(7, emojiHeadings.length * 2);
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: pts >= 5 ? "med" : "low",
        points: pts,
        title: `${emojiHeadings.length} emoji-decorated headings`,
        detail: `Headings like "${emojiHeadings[0].slice(0, 50)}" use the default AI landing-page style.`,
      });
    }

    const glowScore = Number(uiSignals.aiStarterPackHits || 0);
    if (glowScore >= 2) {
      const pts = Math.min(6, glowScore * 2);
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: "low",
        points: pts,
        title: `AI starter-pack visual styling detected`,
        detail: `Purple/indigo hero gradients, blur glassmorphism, emoji eyebrows, or uniform AI card grids.`,
      });
    }

    if (Number(uiSignals.brokenImageCount || 0) >= 2) {
      const pts = 4;
      buildScore += pts;
      findings.push({
        category: "Build Slop",
        severity: "med",
        points: pts,
        title: `${uiSignals.brokenImageCount} broken images detected`,
        detail: `Broken or hallucinated image URLs left on the live page.`,
      });
    }

    buildScore = Math.min(35, buildScore);

    // -----------------------------------------------------------------------
    // PILLAR 3: SEO & E-E-A-T TRUST GAPS (max 20 pts)
    // -----------------------------------------------------------------------
    let trustScore = 0;

    if (!meta.description) {
      trustScore += 4;
      findings.push({
        category: "SEO Trust",
        severity: "low",
        points: 4,
        title: `Missing meta description`,
        detail: `No <meta name="description"> tag found for search engines.`,
      });
    }

    if (!meta.hasFavicon) {
      trustScore += 3;
      findings.push({
        category: "SEO Trust",
        severity: "low",
        points: 3,
        title: `Missing custom favicon`,
        detail: `No icon link declared in <head>.`,
      });
    }

    const hasTrustPage = links.some((l) =>
      /(privacy|terms|legal|imprint|about|contact|par-mums|kontakti|privatuma)/i.test(
        `${l.text || ""} ${l.href || ""}`
      )
    );
    if (totalLinks >= 4 && !hasTrustPage) {
      trustScore += 6;
      findings.push({
        category: "SEO Trust",
        severity: "med",
        points: 6,
        title: `No trust or legal pages linked`,
        detail: `Missing Privacy Policy, Terms, About, or Contact links (hurts Google E-E-A-T trust).`,
      });
    }

    const looksLikeArticle = Boolean(meta.isArticle) || /\/(blog|post|posts|article|articles|news|guide|guides|insights|learn)\b/i.test(url);
    if (looksLikeArticle && wordCount >= 280 && !meta.hasAuthor && !meta.hasPublishedDate) {
      trustScore += 7;
      findings.push({
        category: "SEO Trust",
        severity: "med",
        points: 7,
        title: `Article without author or publish date`,
        detail: `${wordCount} words with no author byline, <time>, or datePublished schema (scaled-content risk).`,
      });
    }

    trustScore = Math.min(20, trustScore);

    // -----------------------------------------------------------------------
    // FINAL SCORE & VERDICT
    // -----------------------------------------------------------------------
    const score = Math.min(100, copyScore + buildScore + trustScore);
    let verdict = "Human Crafted";
    let tier = "clean";
    if (score >= 65) {
      verdict = "Heavy AI Slop";
      tier = "slop";
    } else if (score >= 40) {
      verdict = "Suspicious AI Mix";
      tier = "warn";
    } else if (score >= 20) {
      verdict = "Lightly Polished";
      tier = "mild";
    }

    findings.sort((a, b) => b.points - a.points);

    return {
      score,
      verdict,
      tier,
      url,
      title,
      pillars: {
        copy: { score: copyScore, max: 45 },
        build: { score: buildScore, max: 35 },
        trust: { score: trustScore, max: 20 },
      },
      stats: {
        wordCount,
        emDashCount,
        clicheCount: matchedCliches.length,
        deadLinkCount: deadLinks.length,
        emojiHeadingCount: emojiHeadings.length,
        burstinessCV: burstinessCV !== null ? Number(burstinessCV.toFixed(2)) : null,
        totalParagraphs: scoredParagraphs.length,
        flaggedParagraphs: flaggedParagraphs.length,
        aiParagraphPct,
      },
      paragraphs: scoredParagraphs.slice(0, 30),
      matchedCliches: matchedCliches.map((m) => m.phrase),
      findings,
    };
  }

  function collectPageSnapshot(doc, win) {
    const body = doc.body;
    // Extract prose paragraphs while excluding nav, footer, code, pre, and preview dock
    const paragraphs = [];
    if (body) {
      const blocks = Array.from(body.querySelectorAll("p, blockquote, li")).slice(0, 140);
      for (const el of blocks) {
        if (el.closest("nav, footer, pre, code, script, style, #popup-dock, #slopradar-floating-pill")) continue;
        const txt = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        if (txt.split(/\s+/).length >= 10) paragraphs.push(txt);
      }
    }

    const text = body ? (body.innerText || body.textContent || "") : "";
    const headings = Array.from(doc.querySelectorAll("h1, h2, h3"))
      .filter((el) => !el.closest("#popup-dock"))
      .map((el) => (el.textContent || "").trim())
      .filter(Boolean)
      .slice(0, 60);

    const links = Array.from(doc.querySelectorAll("a"))
      .filter((a) => !a.closest("#popup-dock"))
      .slice(0, 250)
      .map((a) => ({
        href: a.getAttribute("href") || "",
        text: (a.textContent || "").trim().slice(0, 60),
      }));

    const descEl = doc.querySelector('meta[name="description"]');
    const genEl = doc.querySelector('meta[name="generator"]');
    const iconEl = doc.querySelector('link[rel*="icon"]');
    const authorEl = doc.querySelector('meta[name="author"], [rel="author"], [itemprop="author"], .author, .byline');
    const dateEl = doc.querySelector('time[datetime], meta[property="article:published_time"], meta[name="date"]');

    let ldAuthor = false;
    let ldDate = false;
    for (const s of Array.from(doc.querySelectorAll('script[type="application/ld+json"]')).slice(0, 5)) {
      const raw = s.textContent || "";
      if (/"author"\s*:/i.test(raw)) ldAuthor = true;
      if (/"datePublished"\s*:/i.test(raw)) ldDate = true;
    }

    let boldLeadBullets = 0;
    for (const li of Array.from(doc.querySelectorAll("li")).slice(0, 80)) {
      if (li.closest("#popup-dock")) continue;
      const first = li.firstElementChild;
      if (first && (first.tagName === "STRONG" || first.tagName === "B") && /:/.test(first.textContent || "")) {
        boldLeadBullets++;
      }
    }

    let aiStarterPackHits = 0;
    const sampleEls = Array.from(doc.querySelectorAll("section, header, div, h1, span")).slice(0, 50);
    let hasPurpleGrad = false;
    let hasGlassBlur = false;
    let hasGradientText = false;
    for (const el of sampleEls) {
      if (el.closest("#popup-dock")) continue;
      const cls = typeof el.className === "string" ? el.className : "";
      if (/(from-purple|from-indigo|from-violet|to-purple|to-indigo|bg-gradient-to)/i.test(cls)) hasPurpleGrad = true;
      if (/backdrop-blur/i.test(cls)) hasGlassBlur = true;
      if (/bg-clip-text/i.test(cls) && /text-transparent/i.test(cls)) hasGradientText = true;
    }
    if (hasPurpleGrad) aiStarterPackHits++;
    if (hasGlassBlur) aiStarterPackHits++;
    if (hasGradientText) aiStarterPackHits++;
    if (doc.querySelectorAll("img[src*='images.unsplash.com'], img[src*='pravatar.cc']").length >= 2) aiStarterPackHits++;

    const h1 = doc.querySelector("h1");
    if (h1 && !h1.closest("#popup-dock") && h1.previousElementSibling) {
      const prevText = (h1.previousElementSibling.textContent || "").trim();
      if (prevText.length > 0 && prevText.length <= 48 && EMOJI_HEADING_RE.test(prevText)) {
        aiStarterPackHits++;
      }
    }

    let brokenImageCount = 0;
    for (const img of Array.from(doc.querySelectorAll("img")).slice(0, 40)) {
      if (img.closest("#popup-dock")) continue;
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) brokenImageCount++;
    }

    const headHtml = (doc.head ? doc.head.innerHTML : "").slice(0, 8000);
    const bodyHtml = (body ? body.innerHTML : "").slice(0, 8000);

    return {
      url: win ? win.location.href : "",
      title: doc.title || "",
      text,
      paragraphs,
      htmlSample: headHtml + "\n" + bodyHtml,
      headings,
      links,
      meta: {
        description: descEl ? (descEl.getAttribute("content") || "").trim() : "",
        generator: genEl ? (genEl.getAttribute("content") || "").trim() : "",
        hasFavicon: Boolean(iconEl),
        hasAuthor: Boolean(authorEl || ldAuthor),
        hasPublishedDate: Boolean(dateEl || ldDate),
        isArticle: Boolean(doc.querySelector('article, meta[property="og:type"][content="article"]')),
      },
      uiSignals: {
        boldLeadBullets,
        aiStarterPackHits,
        brokenImageCount,
      },
    };
  }

  const api = { analyzeSnapshot, collectPageSnapshot, scoreParagraph, CLICHE_PHRASES };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.SlopRadarEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
