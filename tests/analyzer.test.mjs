import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { analyzeSnapshot } = require("../analyzer.js");

const manifest = JSON.parse(fs.readFileSync(path.resolve("manifest.json"), "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.name.length <= 75, "Chrome Web Store name must be <= 75 chars");
assert.ok(!manifest.name.includes("—"), "No em dash in extension name");

// 1. Clean human-crafted website
const humanReport = analyzeSnapshot({
  url: "https://kristoferss.lv/",
  title: "Kristofers Sondors | Software Developer in Riga",
  text: "I build fast web tools and B2B software in Riga. Most weekends I work on open source CLI utilities or test SQLite query plans. Sometimes a project takes two days. Sometimes it takes three months of debugging weird edge cases in production. You can read my notes or email me directly.",
  htmlSample: "<link rel='icon' href='/favicon.svg'><meta name='description' content='Developer portfolio'>",
  headings: ["Kristofers Sondors", "Projects", "Contact"],
  links: [
    { href: "/projects", text: "Projects" },
    { href: "/about", text: "About" },
    { href: "/contact", text: "Contact" },
    { href: "/privacy", text: "Privacy" },
  ],
  meta: {
    description: "Developer portfolio and tools by Kristofers Sondors.",
    generator: "",
    hasFavicon: true,
    hasAuthor: true,
    hasPublishedDate: true,
  },
  uiSignals: { boldLeadBullets: 0, aiStarterPackHits: 0 },
});

assert.ok(humanReport.score < 20, `Expected human site score < 20, got ${humanReport.score}`);
assert.equal(humanReport.tier, "clean");

// 2. Heavy AI slop vibe-coded SaaS landing page
const slopReport = analyzeSnapshot({
  url: "https://demo-saas.lovable.app/",
  title: "Vite + React + TS",
  text: [
    "In today's fast-paced digital landscape, it's worth noting that teams need a seamless, cutting-edge platform to elevate your workflow — unlock the full potential of your business today.",
    "Whether you're a startup founder or an enterprise leader, our robust, transformative solution stands as a testament to meticulous engineering — designed to empower teams and streamline operations.",
    "Dive into a vibrant realm of holistic synergy — crafted with precision and tailored to your needs so you can take your growth to the next level effortlessly.",
    "Trusted by 10,000+ teams worldwide including Acme Corp and John Doe — our all-in-one platform is a true game-changer built for the future.",
  ].join(" "),
  htmlSample: '<div class="bg-gradient-to-r from-purple-600 to-indigo-600 backdrop-blur-md">lovable.app</div>',
  headings: ["🚀 Supercharge Your Workflow", "✨ Seamless AI Automation", "🎯 Built for Scale"],
  links: [
    { href: "#", text: "Features" },
    { href: "#", text: "Pricing" },
    { href: "#", text: "Docs" },
    { href: "#", text: "Blog" },
    { href: "#", text: "Get Started" },
  ],
  meta: {
    description: "",
    generator: "",
    hasFavicon: false,
    hasAuthor: false,
    hasPublishedDate: false,
  },
  uiSignals: { boldLeadBullets: 6, aiStarterPackHits: 3 },
});

assert.ok(slopReport.score >= 65, `Expected slop site score >= 65, got ${slopReport.score}`);
assert.equal(slopReport.tier, "slop");
assert.ok(slopReport.findings.length >= 6, "Expected multiple concrete findings");

console.log(`PASS: Human site = ${humanReport.score}/100 (${humanReport.verdict}) | Slop site = ${slopReport.score}/100 (${slopReport.verdict})`);
