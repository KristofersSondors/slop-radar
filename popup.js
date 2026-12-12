let activeTabId = null;
let lastReport = null;
let activeCategory = "all";

function $(id) {
  return document.getElementById(id);
}

function tierColor(tier) {
  if (tier === "slop") return "#8e2939";
  if (tier === "warn") return "#8a6420";
  if (tier === "mild") return "#355c7d";
  return "#1f5c44";
}

function polar(cx, cy, r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx, cy, r, startDeg, endDeg) {
  const s = polar(cx, cy, r, startDeg);
  const e = polar(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

function renderGauge(score) {
  const cx = 110;
  const cy = 104;
  const r = 78;
  const start = -132;
  const end = 132;
  const span = end - start; // 264 deg open-bottom arc
  const gap = 10;

  $("arc-track").setAttribute("d", arcPath(cx, cy, r, start, end));

  const pct = Math.max(0, Math.min(100, score));
  const slopEnd = start + (span * pct) / 100;

  if (pct <= 1) {
    $("arc-slop").setAttribute("d", "");
    $("arc-clean").setAttribute("d", arcPath(cx, cy, r, start, end));
  } else if (pct >= 99) {
    $("arc-slop").setAttribute("d", arcPath(cx, cy, r, start, end));
    $("arc-clean").setAttribute("d", "");
  } else {
    const sEnd = Math.max(start + 2, slopEnd - gap / 2);
    const cStart = Math.min(end - 2, slopEnd + gap / 2);
    $("arc-slop").setAttribute("d", arcPath(cx, cy, r, start, sEnd));
    $("arc-clean").setAttribute("d", arcPath(cx, cy, r, cStart, end));
  }
}

function switchMainTab(view, filterCat) {
  document.querySelectorAll(".sr-top-tab").forEach((b) => {
    const on = b.getAttribute("data-view") === view;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
  });
  $("view-overview").classList.toggle("hidden", view !== "overview");
  $("view-details").classList.toggle("hidden", view !== "details");
  if (filterCat) {
    activeCategory = filterCat;
    document.querySelectorAll(".sr-filter").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-cat") === filterCat);
    });
    renderFindings();
  }
}

function renderOverviewInsights(report) {
  const wrap = $("overview-insights");
  wrap.innerHTML = "";
  const cards = [];

  if (report.stats.totalParagraphs >= 2 && report.stats.flaggedParagraphs > 0) {
    cards.push({
      cat: "Copy Slop",
      clean: false,
      text: `${report.stats.flaggedParagraphs} of ${report.stats.totalParagraphs} paragraphs read like AI-generated copy (${report.stats.aiParagraphPct}%)`,
    });
  } else if (report.pillars.copy.score > 0) {
    const parts = [];
    if (report.stats.clicheCount) parts.push(`${report.stats.clicheCount} AI cliché patterns`);
    if (report.stats.emDashCount) parts.push(`${report.stats.emDashCount} em-dashes`);
    cards.push({
      cat: "Copy Slop",
      clean: false,
      text: parts.length ? `${parts.join(" and ")} detected in copy` : "Formulaic AI writing rhythm detected",
    });
  }
  if (report.pillars.build.score > 0) {
    const topBuild = report.findings.find((f) => f.category === "Build Slop");
    cards.push({
      cat: "Build Slop",
      clean: false,
      text: topBuild ? topBuild.title : "AI template & boilerplate tells found",
    });
  }
  if (cards.length === 0) {
    cards.push({
      cat: "all",
      clean: true,
      text: "Copy and page structure read cleanly like human-crafted work",
    });
  }

  for (const c of cards.slice(0, 2)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sr-insight-card";
    btn.innerHTML = `
      <span class="sr-insight-icon ${c.clean ? "clean" : ""}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
          c.clean
            ? '<polyline points="20 6 9 17 4 12"/>'
            : '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>'
        }</svg>
      </span>
      <span class="sr-insight-text"></span>
      <svg class="sr-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
    `;
    btn.querySelector(".sr-insight-text").textContent = c.text;
    btn.addEventListener("click", () => switchMainTab("details", c.cat));
    wrap.appendChild(btn);
  }
}

function renderFindings() {
  if (!lastReport) return;
  const list = $("findings-list");
  list.innerHTML = "";
  const items = activeCategory === "all"
    ? lastReport.findings
    : lastReport.findings.filter((f) => f.category === activeCategory);

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "sr-empty";
    empty.textContent = "No signals detected in this category.";
    list.appendChild(empty);
    return;
  }

  for (const f of items) {
    const row = document.createElement("div");
    row.className = "sr-row";
    row.innerHTML = `<div class="sr-row-top"><span class="sr-row-title"></span><span class="sr-pts">+${f.points}</span></div><div class="sr-row-detail"></div>`;
    row.querySelector(".sr-row-title").textContent = f.title;
    row.querySelector(".sr-row-detail").textContent = f.detail;
    list.appendChild(row);
  }
}

function renderReport(report) {
  lastReport = report;
  $("state-loading").classList.add("hidden");
  $("state-error").classList.add("hidden");
  $("report").classList.remove("hidden");

  try {
    $("host").textContent = new URL(report.url).hostname || report.url;
  } catch {
    $("host").textContent = report.url || "active tab";
  }

  const verdictEl = $("verdict");
  verdictEl.textContent = report.verdict;
  verdictEl.className = `sr-verdict tier-${report.tier}`;
  $("word-sub").textContent = `${report.stats.wordCount.toLocaleString()} words scanned`;

  const summaries = {
    clean: "This page reads like authentic human-crafted content with clean structure.",
    mild: "Mostly human-crafted, with a few light AI phrasing or template tells.",
    warn: "This page looks like a mix of AI-generated copy and template elements.",
    slop: "Strong AI-generated copy, template boilerplate, and trust gaps detected across this page.",
  };
  $("summary-copy").textContent = summaries[report.tier] || "";

  $("score-num").textContent = String(report.score);
  $("leg-slop").textContent = `${report.score}%`;
  $("leg-clean").textContent = `${100 - report.score}%`;
  renderGauge(report.score);
  renderOverviewInsights(report);

  $("p-copy").textContent = `${report.pillars.copy.score}/${report.pillars.copy.max}`;
  $("p-build").textContent = `${report.pillars.build.score}/${report.pillars.build.max}`;
  $("p-trust").textContent = `${report.pillars.trust.score}/${report.pillars.trust.max}`;
  renderFindings();

  chrome.runtime.sendMessage({
    type: "SET_BADGE",
    tabId: activeTabId,
    score: report.score,
    color: tierColor(report.tier),
  });
}

function showError(msg) {
  $("state-loading").classList.add("hidden");
  $("report").classList.add("hidden");
  const box = $("state-error");
  box.textContent = msg;
  box.classList.remove("hidden");
}

function buildMarkdownSummary(report) {
  const lines = [
    `SlopRadar Audit: ${report.url}`,
    `Score: ${report.score}% (${report.verdict})`,
    `Copy: ${report.pillars.copy.score}/${report.pillars.copy.max} | Build: ${report.pillars.build.score}/${report.pillars.build.max} | Trust: ${report.pillars.trust.score}/${report.pillars.trust.max}`,
    "",
    "Findings:",
  ];
  for (const f of report.findings) {
    lines.push(`- [${f.category} +${f.points}] ${f.title}: ${f.detail}`);
  }
  return lines.join("\n");
}

async function scanActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || !tab.url) {
      showError("No active tab found.");
      return;
    }
    if (/^(chrome|edge|about|chrome-extension):/i.test(tab.url)) {
      showError("Browser internal pages cannot be scanned. Open any website and click SlopRadar.");
      return;
    }
    activeTabId = tab.id;

    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["analyzer.js"] });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const snap = window.SlopRadarEngine.collectPageSnapshot(document, window);
        return window.SlopRadarEngine.analyzeSnapshot(snap);
      },
    });
    if (!result) {
      showError("Could not analyze this page.");
      return;
    }
    renderReport(result);
  } catch {
    showError("Unable to scan this page. Try reloading the tab first.");
  }
}

document.querySelectorAll(".sr-top-tab").forEach((btn) => {
  btn.addEventListener("click", () => switchMainTab(btn.getAttribute("data-view") || "overview"));
});

document.querySelectorAll(".sr-filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeCategory = btn.getAttribute("data-cat") || "all";
    document.querySelectorAll(".sr-filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderFindings();
  });
});

$("btn-highlight").addEventListener("click", async () => {
  if (!activeTabId || !lastReport) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: activeTabId }, files: ["highlighter.js"] });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: activeTabId },
      args: [lastReport],
      func: (report) => window.SlopRadarHighlighter.applyHighlights(report),
    });
    $("btn-highlight-label").textContent =
      result && result.highlighted ? `Clear highlights (${result.count})` : "Highlight on page";
  } catch {}
});

$("btn-copy").addEventListener("click", async () => {
  if (!lastReport) return;
  try {
    await navigator.clipboard.writeText(buildMarkdownSummary(lastReport));
    $("btn-copy-label").textContent = "Copied";
    setTimeout(() => {
      $("btn-copy-label").textContent = "Copy audit";
    }, 1400);
  } catch {}
});

scanActiveTab();
