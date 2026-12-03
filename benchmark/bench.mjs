#!/usr/bin/env node
/**
 * CoolTab benchmark harness.
 *
 * Automates load + idle metrics for CoolTab and default new tab pages of the
 * Chromium browsers installed on this machine. Numbers that only Chrome's
 * Task Manager exposes (CPU %, idle wake-ups, GPU memory, memory footprint)
 * stay manual — see benchmark/README.md.
 *
 * Usage:
 *   node benchmark/bench.mjs                     # run all detected subjects
 *   node benchmark/bench.mjs cooltab brave        # run a subset
 *   node benchmark/bench.mjs --runs=10 --settle=30 --samples=12
 *   node benchmark/bench.mjs --chrome="C:\path\to\chrome.exe"
 *
 * Output: benchmark/results/<subject>.json (raw runs + medians) and a
 * console summary table. Medians, not averages: one background hiccup
 * shouldn't skew the numbers.
 */

import puppeteer from "puppeteer-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RESULTS_DIR = path.join(ROOT, "benchmark", "results");

// ── CLI ────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const opts = {runs: 10, settle: 30, samples: 12, chrome: null, cooltabHost: null};
const wanted = [];
for (const a of args) {
    const m = a.match(/^--(\w+)=(.*)$/);
    if (m) {
        if (m[1] in opts) opts[m[1]] = isNaN(Number(m[2])) ? m[2] : Number(m[2]);
    } else if (!a.startsWith("--")) {
        wanted.push(a);
    }
}

// ── Subject definitions ────────────────────────────────────────────────────
const HOME = os.homedir();
const PF = "C:/Program Files";
const PF86 = "C:/Program Files (x86)";

const CHROMIUM_BROWSERS = {
    brave: {
        label: "Brave (default new tab)",
        candidates: [
            `${HOME}/AppData/Local/BraveSoftware/Brave-Browser/Application/brave.exe`,
            `${PF86}/BraveSoftware/Brave-Browser/Application/brave.exe`,
            `${PF}/BraveSoftware/Brave-Browser/Application/brave.exe`,
        ],
        newTabUrls: ["brave://newtab", "chrome://newtab"],
    },
    chrome: {
        label: "Chrome (default new tab)",
        candidates: [
            `${PF}/Google/Chrome/Application/chrome.exe`,
            `${PF86}/Google/Chrome/Application/chrome.exe`,
            `${HOME}/AppData/Local/Google/Chrome/Application/chrome.exe`,
        ],
        newTabUrls: ["chrome://newtab"],
    },
    edge: {
        label: "Edge (default new tab)",
        candidates: [
            `${PF86}/Microsoft/Edge/Application/msedge.exe`,
            `${PF}/Microsoft/Edge/Application/msedge.exe`,
        ],
        newTabUrls: ["edge://newtab"],
    },
};

function findExecutable(subject) {
    for (const p of CHROMIUM_BROWSERS[subject].candidates) {
        if (opts.chrome && subject === "chrome" ? p === opts.chrome : fs.existsSync(p)) {
            return opts.chrome && subject === "chrome" ? opts.chrome : p;
        }
    }
    return null;
}

// CoolTab runs inside whichever Chromium browser the user picks. Chrome 137+
// and Brave block --load-extension, so Edge is preferred. Override with
// --cooltab-host=chrome|edge|brave if your build still allows it.
const HOST_PREFERENCE = ["edge", "chrome", "brave"];

function resolveSubjects() {
    const available = Object.keys(CHROMIUM_BROWSERS).filter(findExecutable);
    const cooltabHost =
        opts.cooltabHost && available.includes(opts.cooltabHost)
            ? opts.cooltabHost
            : HOST_PREFERENCE.map((h) => (available.includes(h) ? h : null)).find(Boolean);
    const subjects = [];
    if (cooltabHost) {
        subjects.push({id: "cooltab", label: `CoolTab (in ${cooltabHost[0].toUpperCase() + cooltabHost.slice(1)})`, browser: cooltabHost, withExtension: true});
    } else {
        console.warn("!! No Chromium browser found — cannot benchmark CoolTab.");
    }
    for (const b of available) {
        subjects.push({id: b, label: CHROMIUM_BROWSERS[b].label, browser: b, withExtension: false});
    }
    return subjects.filter(s => wanted.length === 0 || wanted.includes(s.id));
}

// ── Helpers ────────────────────────────────────────────────────────────────
function median(values) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round(v, digits = 1) {
    return v === null || v === undefined || Number.isNaN(v) ? null : Number(v.toFixed(digits));
}

// Injected before every navigation: collects long tasks and the final LCP.
const COLLECTOR = `
    window.__lt = {count: 0, total: 0, max: 0};
    window.__lcp = 0;
    try {
        new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
                window.__lt.count++;
                window.__lt.total += e.duration;
                window.__lt.max = Math.max(window.__lt.max, e.duration);
            }
        }).observe({entryTypes: ["longtask"]});
    } catch {}
    try {
        new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) window.__lcp = entries[entries.length - 1].startTime;
        }).observe({type: "largest-contentful-paint", buffered: true});
    } catch {}
`;

async function readPageMetrics(page) {
    return page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] || {};
        const paints = {};
        for (const p of performance.getEntriesByType("paint")) paints[p.name] = p.startTime;
        const resources = performance.getEntriesByType("resource");
        const mem = performance.memory || {};
        return {
            loadEventEnd: nav.loadEventEnd || null,
            domContentLoaded: nav.domContentLoadedEventEnd || null,
            firstPaint: paints["first-paint"] ?? null,
            fcp: paints["first-contentful-paint"] ?? null,
            lcp: window.__lcp || null,
            longTasks: window.__lt ? window.__lt.count : null,
            longTaskTotal: window.__lt ? window.__lt.total : null,
            longTaskMax: window.__lt ? window.__lt.max : null,
            resourceCount: resources.length,
            resourceBytes: resources.reduce((sum, r) => sum + (r.transferSize || 0), 0),
            jsHeapMB: mem.usedJSHeapSize ? mem.usedJSHeapSize / 1048576 : null,
        };
    });
}

async function openNewTab(browser, subject) {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(COLLECTOR);
    await page.setViewport({width: 1440, height: 900});

    const urls = CHROMIUM_BROWSERS[subject.browser].newTabUrls;
    let lastErr = null;
    for (const url of urls) {
        try {
            await page.goto(url, {waitUntil: "load", timeout: 30000});
            lastErr = null;
            break;
        } catch (e) {
            lastErr = e;
            try {
                await page.goto(url, {waitUntil: "domcontentloaded", timeout: 15000});
                lastErr = null;
                break;
            } catch (e2) {
                lastErr = e2;
            }
        }
    }
    if (lastErr) throw lastErr;

    // The extension overrides the new tab; if we're still on the browser's own
    // page, --load-extension was blocked and the run would measure the wrong thing.
    if (subject.withExtension && !page.url().startsWith("chrome-extension://")) {
        throw new Error(
            `New tab was not overridden by CoolTab (landed on ${page.url()}). ` +
            `This browser likely blocks --load-extension (Brave does). ` +
            `Run the cooltab subject in Chrome or Edge.`,
        );
    }
    return page;
}

async function runLoadPhase(browser, subject) {
    const runs = [];
    for (let i = 0; i < opts.runs; i++) {
        const page = await openNewTab(browser, subject);
        // Give LCP candidates and late paints a moment to settle before reading.
        await new Promise((r) => setTimeout(r, 3000));
        const metrics = await readPageMetrics(page);
        metrics.finalUrl = page.url().slice(0, 80);
        runs.push(metrics);
        process.stdout.write(`  load run ${i + 1}/${opts.runs}: load=${round(metrics.loadEventEnd)}ms fcp=${round(metrics.fcp)}ms lcp=${round(metrics.lcp)}ms\n`);
        await page.close();
    }
    return runs;
}

async function runIdlePhase(browser, subject) {
    const page = await openNewTab(browser, subject);

    process.stdout.write(`  settling ${opts.settle}s...\n`);
    await new Promise((r) => setTimeout(r, opts.settle * 1000));

    const cdp = await page.createCDPSession();
    await cdp.send("Performance.enable");

    const snap = (await cdp.send("Performance.getMetrics")).metrics.reduce((acc, m) => {
        acc[m.name] = m.value;
        return acc;
    }, {});

    const heapSamples = [];
    for (let i = 0; i < opts.samples; i++) {
        await new Promise((r) => setTimeout(r, 5000));
        const m = await readPageMetrics(page);
        heapSamples.push(m.jsHeapMB);
        process.stdout.write(`  idle sample ${i + 1}/${opts.samples}: heap=${round(m.jsHeapMB, 2)}MB\n`);
    }

    const snap2 = (await cdp.send("Performance.getMetrics")).metrics.reduce((acc, m) => {
        acc[m.name] = m.value;
        return acc;
    }, {});

    const idle = {
        windowSec: opts.samples * 5,
        taskDuration: snap2.TaskDuration - snap.TaskDuration,
        scriptDuration: snap2.ScriptDuration - snap.ScriptDuration,
        layoutDuration: snap2.LayoutDuration - snap.LayoutDuration,
        recalcStyleCount: snap2.RecalcStyleCount - snap.RecalcStyleCount,
        layoutCount: snap2.LayoutCount - snap.LayoutCount,
        domNodes: snap2.Nodes ?? null,
        jsListeners: snap2.JSEventListeners ?? null,
        jsHeapMedianMB: median(heapSamples.filter((v) => v !== null)),
        jsHeapMaxMB: heapSamples.filter((v) => v !== null).length ? Math.max(...heapSamples.filter((v) => v !== null)) : null,
        finalUrl: page.url().slice(0, 80),
    };
    await page.close();
    return idle;
}

// ── Main ────────────────────────────────────────────────────────────────────
async function launchBrowser(subject) {
    const executablePath = findExecutable(subject.browser);
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cooltab-bench-"));
    const args = [
        `--user-data-dir=${userDataDir}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-crash-restore-bubble",
        "--window-size=1440,900",
        "--restore-last-session=false",
    ];
    if (subject.withExtension) {
        const ext = path.join(ROOT, "dist", "chrome");
        args.push(`--disable-extensions-except=${ext}`, `--load-extension=${ext}`);
    }
    const browser = await puppeteer.launch({executablePath, headless: false, args});
    browser.__userDataDir = userDataDir;
    return browser;
}

function summarize(subject, loadRuns, idle) {
    const pick = (key) => loadRuns.map((r) => r[key]).filter((v) => typeof v === "number" && v > 0);
    return {
        subject: subject.id,
        label: subject.label,
        date: new Date().toISOString(),
        params: {runs: opts.runs, settleSec: opts.settle, idleWindowSec: opts.samples * 5},
        load: {
            loadEventEndMs: round(median(pick("loadEventEnd"))),
            domContentLoadedMs: round(median(pick("domContentLoaded"))),
            firstPaintMs: round(median(pick("firstPaint"))),
            fcpMs: round(median(pick("fcp"))),
            lcpMs: round(median(pick("lcp"))),
            longTaskCount: round(median(loadRuns.map((r) => r.longTasks || 0))),
            longTaskTotalMs: round(median(loadRuns.map((r) => r.longTaskTotal || 0))),
            longTaskMaxMs: round(median(loadRuns.map((r) => r.longTaskMax || 0))),
            resourceCount: round(median(loadRuns.map((r) => r.resourceCount || 0))),
            resourceKB: round(median(loadRuns.map((r) => (r.resourceBytes || 0) / 1024))),
            jsHeapAfterLoadMB: round(median(pick("jsHeapMB")), 2),
        },
        idle,
    };
}

async function main() {
    fs.mkdirSync(RESULTS_DIR, {recursive: true});
    const subjects = resolveSubjects();

    console.log(`\nCoolTab benchmark — ${new Date().toISOString().slice(0, 10)}`);
    console.log(`Params: ${opts.runs} load runs, ${opts.settle}s settle, ${opts.samples * 5}s idle window\n`);

    if (!subjects.length) {
        console.log("Nothing to run. Check browser paths (see benchmark/README.md).");
        return;
    }

    const summaries = [];
    for (const subject of subjects) {
        console.log(`\n=== ${subject.label} ===`);
        let browser;
        try {
            browser = await launchBrowser(subject);
            const loadRuns = await runLoadPhase(browser, subject);
            const idle = await runIdlePhase(browser, subject);
            const summary = summarize(subject, loadRuns, idle);
            summaries.push(summary);

            const raw = {summary, loadRuns};
            fs.writeFileSync(path.join(RESULTS_DIR, `${subject.id}.json`), JSON.stringify(raw, null, 2));
            console.log(`  saved -> benchmark/results/${subject.id}.json`);
        } catch (e) {
            console.error(`  FAILED: ${e.message}`);
        } finally {
            if (browser) {
                await browser.close().catch(() => {});
                try {
                    fs.rmSync(browser.__userDataDir, {recursive: true, force: true});
                } catch {}
            }
        }
    }

    // Console summary table
    if (summaries.length) {
        const rows = [
            ["Metric", ...summaries.map((s) => s.label)],
            ["Load (median)", ...summaries.map((s) => (s.load.loadEventEndMs ?? "n/a") + " ms")],
            ["FCP", ...summaries.map((s) => (s.load.fcpMs ?? "n/a") + " ms")],
            ["LCP", ...summaries.map((s) => (s.load.lcpMs ?? "n/a") + " ms")],
            ["Long tasks on load", ...summaries.map((s) => `${s.load.longTaskCount}x / ${s.load.longTaskTotalMs} ms`)],
            ["JS heap after load", ...summaries.map((s) => (s.load.jsHeapAfterLoadMB ?? "n/a") + " MB")],
            [`Idle task CPU (${opts.samples * 5}s)`, ...summaries.map((s) => round(s.idle.taskDuration) + " s")],
            [`Idle script CPU`, ...summaries.map((s) => round(s.idle.scriptDuration) + " s")],
            [`Idle layouts / restyles`, ...summaries.map((s) => `${round(s.idle.layoutCount, 0)} / ${round(s.idle.recalcStyleCount, 0)}`)],
            ["Idle JS heap (median)", ...summaries.map((s) => (s.idle.jsHeapMedianMB ?? "n/a") + " MB")],
            ["DOM nodes / listeners", ...summaries.map((s) => `${s.idle.domNodes ?? "?"} / ${s.idle.jsListeners ?? "?"}`)],
        ];
        console.log("\n──────── SUMMARY (medians) ────────");
        for (const row of rows) {
            console.log(row.map((cell, i) => (i === 0 ? String(cell).padEnd(26) : String(cell).padStart(24))).join(""));
        }
        console.log("\nTask Manager metrics (CPU %, wake-ups, GPU memory, footprint) → manual, see benchmark/README.md");
        console.log("Firefox → manual, see benchmark/README.md\n");
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
