/* SlopRadar Live Page Highlighter
 * Highlights detected AI clichés, em-dash clusters, emoji headings, and dead "#" links on the page.
 */
(function () {
  const STYLE_ID = "slopradar-highlight-style";
  const PILL_ID = "slopradar-floating-pill";
  const MARK_CLASS = "slopradar-mark";
  const LINK_CLASS = "slopradar-dead-link";

  function clearHighlights() {
    document.querySelectorAll(`.${MARK_CLASS}`).forEach((el) => {
      const parent = el.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ""), el);
        parent.normalize();
      }
    });
    document.querySelectorAll(`.${LINK_CLASS}`).forEach((el) => {
      el.classList.remove(LINK_CLASS);
      el.removeAttribute("data-slopradar-tip");
    });
    const pill = document.getElementById(PILL_ID);
    if (pill) pill.remove();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
    window.__SLOPRADAR_HIGHLIGHTED__ = false;
    return { highlighted: false, count: 0 };
  }

  function applyHighlights(report) {
    if (window.__SLOPRADAR_HIGHLIGHTED__) {
      return clearHighlights();
    }

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .${MARK_CLASS} {
        background: rgba(142, 41, 57, 0.16) !important;
        border-bottom: 2px solid #8e2939 !important;
        border-radius: 3px !important;
        padding: 0 2px !important;
        color: inherit !important;
        cursor: help !important;
      }
      .${LINK_CLASS} {
        outline: 2px dashed #8e2939 !important;
        outline-offset: 2px !important;
      }
      #${PILL_ID} {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        border-radius: 10px;
        background: #0f1117;
        color: #f8fafc;
        border: 1px solid #2a2f3d;
        font: 600 13px/1.2 system-ui, -apple-system, sans-serif;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      }
      #${PILL_ID} button {
        border: 1px solid #334155;
        background: #1e293b;
        color: #f8fafc;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 12px;
        cursor: pointer;
      }
      #${PILL_ID} button:hover {
        background: #334155;
      }
    `;
    document.head.appendChild(style);

    let count = 0;
    const phrases = (report && report.matchedCliches ? report.matchedCliches : []).slice(0, 20);
    const terms = [...phrases, "—"];

    if (terms.length > 0 && document.body) {
      const escaped = terms
        .filter(Boolean)
        .map((t) => (t === "—" ? "—" : `\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`));
      const regex = new RegExp(`(${escaped.join("|")})`, "gi");

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "PRE"].includes(tag)) {
            return NodeFilter.FILTER_REJECT;
          }
          if (parent.closest(`#${PILL_ID}`) || parent.closest("#popup-dock") || parent.classList.contains(MARK_CLASS)) {
            return NodeFilter.FILTER_REJECT;
          }
          return regex.test(node.nodeValue || "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
      });

      const nodes = [];
      while (walker.nextNode() && nodes.length < 180) {
        nodes.push(walker.currentNode);
      }

      for (const textNode of nodes) {
        const text = textNode.nodeValue || "";
        regex.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let lastIdx = 0;
        let match;
        while ((match = regex.exec(text)) !== null) {
          if (match.index > lastIdx) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
          }
          const mark = document.createElement("mark");
          mark.className = MARK_CLASS;
          mark.textContent = match[0];
          mark.title = match[0] === "—" ? "SlopRadar: Em-dash overuse signal" : `SlopRadar: AI cliché "${match[0]}"`;
          frag.appendChild(mark);
          count++;
          lastIdx = regex.lastIndex;
        }
        if (lastIdx < text.length) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx)));
        }
        if (textNode.parentNode) {
          textNode.parentNode.replaceChild(frag, textNode);
        }
      }
    }

    // Highlight dead placeholder links
    document.querySelectorAll('a[href="#"], a[href=""]').forEach((a) => {
      a.classList.add(LINK_CLASS);
      a.title = "SlopRadar: Dead placeholder link (#)";
      count++;
    });

    const pill = document.createElement("div");
    pill.id = PILL_ID;
    const score = report ? report.score : 0;
    const verdict = report ? report.verdict : "Scanned";
    pill.innerHTML = `<span>SlopRadar: <b>${score}/100</b> (${verdict}) · ${count} marks</span><button type="button">Clear</button>`;
    pill.querySelector("button").addEventListener("click", clearHighlights);
    document.body.appendChild(pill);

    window.__SLOPRADAR_HIGHLIGHTED__ = true;
    return { highlighted: true, count };
  }

  window.SlopRadarHighlighter = { applyHighlights, clearHighlights };
})();
