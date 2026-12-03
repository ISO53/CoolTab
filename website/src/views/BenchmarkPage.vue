<template>
    <div class="benchmark-page">
        <!-- Header -->
        <header class="page-header">
            <h1>Performance Benchmarks</h1>
            <p class="page-lede">
                CoolTab turns the browser’s most visited page into a full dashboard without the usual
                tax: no freeze on open, no memory bloat, no background churn. We put that claim through
                an automated DevTools Protocol suite, ten cold opens and a sixty second idle window per
                browser, medians only, on fresh isolated profiles. CoolTab v1.23.21, December 2026.
            </p>
            <button class="quiet-button" @click="scrollTo('full-table')">Full results</button>
        </header>

        <!-- Headline numbers -->
        <section class="kpi-section container" aria-label="Headline results">
            <div class="kpi-grid">
                <div class="kpi-card" v-for="kpi in headlineKpis" :key="kpi.label">
                    <span class="kpi-value">{{ kpi.value }}</span>
                    <span class="kpi-label">{{ kpi.label }}</span>
                    <span class="kpi-sub">{{ kpi.sub }}</span>
                </div>
            </div>
        </section>

        <!-- What each tab carries -->
        <section id="context" class="section container">
            <h2>What each new tab carries</h2>
            <p class="section-sub">Raw speed only means something next to what each page is doing.</p>

            <div class="subject-grid">
                <article
                    v-for="subject in subjectProfiles"
                    :key="subject.name"
                    class="subject-card"
                    :class="{ 'subject-card--cooltab': subject.isCoolTab }"
                >
                    <div class="subject-top">
                        <h3>{{ subject.name }}</h3>
                        <span class="subject-badge" :class="subject.badgeClass">{{ subject.density }}</span>
                    </div>
                    <p class="subject-version">{{ subject.version }}</p>
                    <p class="subject-desc">{{ subject.contents }}</p>
                    <div class="subject-stats">
                        <div class="subject-stat">
                            <span class="stat-k">Nodes</span>
                            <span class="stat-v">{{ subject.domNodes }}</span>
                        </div>
                        <div class="subject-stat">
                            <span class="stat-k">Listeners</span>
                            <span class="stat-v">{{ subject.listeners }}</span>
                        </div>
                        <div class="subject-stat">
                            <span class="stat-k">Idle heap</span>
                            <span class="stat-v">{{ subject.idleHeap }}</span>
                        </div>
                    </div>
                </article>
            </div>

            <p class="takeaway">
                Chrome and Brave ship pages that are mostly empty. CoolTab, with thirteen live widgets,
                still loads faster, freezes less and fits in under half the memory. Next to Edge, the only
                stock tab that ships widgets of its own, CoolTab loads 17.3 times faster on 85 times less memory.
            </p>
        </section>

        <!-- Charts -->
        <section id="charts" class="section container">
            <h2>Head to head</h2>
            <p class="section-sub">Captured through the Chromium DevTools Protocol on fresh, isolated profiles.</p>

            <div class="chart-block" v-for="chart in charts" :key="chart.id">
                <div class="chart-copy">
                    <h3>{{ chart.title }}</h3>
                    <p class="chart-caption">{{ chart.caption }}</p>
                    <button
                        v-if="chart.zoomable"
                        class="quiet-button"
                        @click="toggleEdge(chart.key)"
                    >
                        {{ includeEdge[chart.key] ? 'Hide Edge' : 'Show Edge' }}
                    </button>
                </div>
                <div class="chart-frame">
                    <Bar :data="chartData[chart.key]" :options="chartOptions(chart.unit)" />
                </div>
            </div>
        </section>

        <!-- Real-world footprint -->
        <section class="section container">
            <h2>Beyond the JS heap</h2>
            <p class="section-sub">CoolTab v1.23.21 read directly from Task Manager and the heap profiler.</p>

            <div class="footprint-grid">
                <div class="footprint-card" v-for="card in deepDiveCards" :key="card.title">
                    <span class="footprint-value">{{ card.value }}</span>
                    <span class="footprint-title">{{ card.title }}</span>
                    <p class="footprint-detail">{{ card.detail }}</p>
                </div>
            </div>
        </section>

        <!-- Full dataset -->
        <section id="full-table" class="section container">
            <h2>The full dataset</h2>
            <p class="section-sub">Every metric the harness records, all four browsers side by side.</p>

            <div class="table-wrap">
                <table class="results-table">
                    <thead>
                        <tr>
                            <th>Metric</th>
                            <th>CoolTab</th>
                            <th>Brave</th>
                            <th>Chrome</th>
                            <th>Edge</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in fullTableRows" :key="row.metric">
                            <td class="metric-cell">
                                <span class="metric-name">{{ row.metric }}</span>
                                <span class="metric-hint">{{ row.hint }}</span>
                            </td>
                            <td :class="{ 'cooltab-col': true, 'best-val': row.best === 'cooltab' }">{{ row.cooltab }}</td>
                            <td :class="{ 'best-val': row.best === 'brave' }">{{ row.brave }}</td>
                            <td :class="{ 'best-val': row.best === 'chrome' }">{{ row.chrome }}</td>
                            <td :class="{ 'best-val': row.best === 'edge' }">{{ row.edge }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>

        <!-- Methodology -->
        <section id="methodology" class="section container">
            <h2>How we tested</h2>
            <p class="section-sub">Numbers only count when the machine, versions and caveats are out in the open.</p>

            <div class="env-grid">
                <div class="env-item" v-for="item in envSpecs" :key="item.label">
                    <span class="env-label">{{ item.label }}</span>
                    <span class="env-value">{{ item.value }}</span>
                </div>
            </div>

            <div class="method-grid">
                <div class="method-card" v-for="card in methodCards" :key="card.title">
                    <h4>{{ card.title }}</h4>
                    <p>{{ card.body }}</p>
                </div>
            </div>

            <a
                href="https://github.com/iso53/CoolTab/tree/master/benchmark"
                target="_blank"
                rel="noopener noreferrer"
                class="repo-link"
            >
                Run the benchmark harness yourself
            </a>
        </section>
    </div>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { Bar } from 'vue-chartjs'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ChartDataLabels)

// Verified automated results, benchmark/results/*.json, December 2026
const RAW = {
    load: [
        ['CoolTab', 95.1],
        ['Brave', 151.7],
        ['Chrome', 162.3],
        ['Edge', 1644.0]
    ],
    longTasks: [
        ['CoolTab', 0],
        ['Chrome', 70],
        ['Brave', 79.5],
        ['Edge', 455]
    ],
    heap: [
        ['CoolTab', 3.21],
        ['Brave', 6.19],
        ['Chrome', 7.71],
        ['Edge', 274.47]
    ]
}

const includeEdge = reactive({
    load: false,
    heap: false
})

const headlineKpis = [
    { value: '1.7×', label: 'faster load than Chrome', sub: '95.1 ms against 162.3 ms, with zero long tasks' },
    { value: '17.3×', label: 'faster load than Edge', sub: '95.1 ms against 1,644 ms on their widget feed' },
    { value: '2.4×', label: 'leaner idle memory than Chrome', sub: '3.21 MB against 7.71 MB, 85× less than Edge' },
    { value: '0', label: 'main-thread freezes on open', sub: 'Chrome and Brave stall once each, Edge five times' }
]

const subjectProfiles = [
    {
        name: 'CoolTab',
        version: 'v1.23.21, default settings',
        density: '13 live widgets',
        badgeClass: 'badge--cooltab',
        isCoolTab: true,
        contents: 'A full dashboard: search, quick links, todos, two clocks, three weather views, two live stock charts and a globe.',
        domNodes: '680',
        listeners: '76',
        idleHeap: '3.21 MB'
    },
    {
        name: 'Chrome',
        version: 'v158.0.8127.108',
        density: 'mostly empty',
        badgeClass: 'badge--muted',
        isCoolTab: false,
        contents: 'A logo, a search box and shortcut tiles. No live data of any kind.',
        domNodes: '3,614',
        listeners: '286',
        idleHeap: '7.71 MB'
    },
    {
        name: 'Brave',
        version: 'v158.1.100.59',
        density: 'minimal',
        badgeClass: 'badge--muted',
        isCoolTab: false,
        contents: 'A photo, a static clock and a privacy counter.',
        domNodes: '992',
        listeners: '233',
        idleHeap: '6.19 MB'
    },
    {
        name: 'Edge',
        version: 'v158.0.4370.45',
        density: 'loaded feed',
        badgeClass: 'badge--warn',
        isCoolTab: false,
        contents: 'The one stock tab that ships widgets: news, weather, markets and promo tiles.',
        domNodes: '32,465',
        listeners: '2,651',
        idleHeap: '274.47 MB'
    }
]

const charts = [
    {
        id: 'load',
        key: 'load',
        title: 'Initial load',
        unit: 'ms',
        zoomable: true,
        caption: 'From the moment you press Ctrl+T to the moment the page finishes loading, the browser load event. CoolTab completes it in 95.1 ms. The Edge feed fires 214 network requests and takes 1,644 ms, 17.3× longer.'
    },
    {
        id: 'longtasks',
        key: 'longTasks',
        title: 'Freezes on open',
        unit: 'ms',
        zoomable: false,
        caption: 'Any task that blocks the main thread past 50 ms stalls clicks, typing and animation: the browser calls these long tasks. CoolTab opens with none. A nearly empty Chrome tab stalls once for 70 ms, Brave for 79.5 ms, and the Edge feed freezes five times for 455 ms in total.'
    },
    {
        id: 'heap',
        key: 'heap',
        title: 'Idle memory',
        unit: 'MB',
        zoomable: true,
        caption: 'Live JavaScript memory held while the tab sits open for a full minute, sampled after a 30 second settle. Everything kept here is memory your other tabs cannot use: CoolTab holds 3.21 MB, Chrome 7.71 MB, Brave 6.19 MB and the Edge feed 274.47 MB, roughly 85× more.'
    }
]

const deepDiveCards = [
    {
        value: '68.8 MB',
        title: 'Whole process, one tab',
        detail: 'Full OS memory with a custom wallpaper and blur surfaces. The JS heap inside it is 3.21 MB, 2.4× leaner than Chrome and 85× leaner than Edge.'
    },
    {
        value: '+5.7 MB',
        title: 'Per extra tab',
        detail: 'Five open tabs share one renderer: 91.7 MB RAM and 48.6 MB GPU memory in total.'
    },
    {
        value: '0',
        title: 'Leaks under stress',
        detail: 'Zero detached DOM nodes and zero console errors after four rounds of opening and closing every panel.'
    },
    {
        value: '35.5 KB',
        title: 'Critical CSS',
        detail: 'Plus 230 KB of initial JS. The sidebar, tour and screenshot engine load only when opened.'
    }
]

const fullTableRows = [
    { metric: 'Full load (loadEventEnd)', hint: 'median of 10 opens', cooltab: '95.1 ms', brave: '151.7 ms', chrome: '162.3 ms', edge: '1,644.0 ms', best: 'cooltab' },
    { metric: 'DOMContentLoaded', hint: 'median of 10 opens', cooltab: '62.9 ms', brave: '150.4 ms', chrome: '140.3 ms', edge: '796.2 ms', best: 'cooltab' },
    { metric: 'First contentful paint', hint: 'median of 10 opens', cooltab: '124 ms', brave: '206 ms', chrome: '162 ms', edge: '380 ms', best: 'cooltab' },
    { metric: 'Largest contentful paint', hint: 'median of 10 opens', cooltab: '124 ms', brave: '266 ms', chrome: '178 ms', edge: '694 ms', best: 'cooltab' },
    { metric: 'Long tasks on load, 50 ms and up', hint: 'count and total time', cooltab: '0, 0 ms', brave: '1, 79.5 ms', chrome: '1, 70.0 ms', edge: '5, 455.0 ms', best: 'cooltab' },
    { metric: 'Idle JS heap', hint: '60 s median, 12 samples', cooltab: '3.21 MB', brave: '6.19 MB', chrome: '7.71 MB', edge: '274.47 MB', best: 'cooltab' },
    { metric: 'DOM nodes at idle', hint: 'live nodes in the document', cooltab: '680', brave: '992', chrome: '3,614', edge: '32,465', best: 'cooltab' },
    { metric: 'JS event listeners', hint: 'active at idle', cooltab: '76', brave: '233', chrome: '286', edge: '2,651', best: 'cooltab' },
    { metric: 'Idle script CPU', hint: '60 s total, DevTools protocol', cooltab: '2.6 ms', brave: '1.9 ms', chrome: '0.0 ms', edge: '402.3 ms', best: 'chrome' },
    { metric: 'Idle main-thread tasks', hint: '60 s total, DevTools protocol', cooltab: '0.74 s', brave: '0.03 s', chrome: '0.03 s', edge: '2.36 s', best: 'brave' }
]

const envSpecs = [
    { label: 'Processor', value: 'AMD Ryzen 5 5500U (6C / 12T)' },
    { label: 'Graphics', value: 'AMD Radeon integrated graphics' },
    { label: 'Memory', value: '16 GB RAM' },
    { label: 'Operating system', value: 'Windows 11 Pro, build 26300' },
    { label: 'CoolTab build', value: 'v1.23.21, all 13 widgets on' },
    { label: 'Browsers', value: 'Chrome 158, Brave 158, Edge 158' }
]

const methodCards = [
    {
        title: 'Automated and isolated',
        body: 'A puppeteer script drives each browser in its own temporary profile at 1440×900, other extensions off.'
    },
    {
        title: 'Medians, not averages',
        body: 'Ten opens per browser. Idle numbers settle for 30 seconds, then record a 60 second window.'
    },
    {
        title: 'Caveats',
        body: 'Chrome 137 and Brave block extension loading, so CoolTab runs in Edge, the same Chromium 158 engine. Firefox has no protocol access and stays out of the automated suite.'
    },
    {
        title: 'Honest about idle CPU',
        body: 'Static Chrome and Brave tabs do almost nothing at idle. The 0.74 s of CoolTab main-thread time per minute is its stock and weather charts rotating every 8 seconds.'
    }
]

// Chart helpers
const coolTabColor = 'rgba(242, 242, 240, 0.92)'
const coolTabColorHover = 'rgba(255, 255, 255, 1)'
const competitorColor = 'rgba(255, 255, 255, 0.07)'
const competitorColorHover = 'rgba(255, 255, 255, 0.14)'

function buildBarData(rawEntries, showEdge = true) {
    const filtered = showEdge ? rawEntries : rawEntries.filter(([name]) => name !== 'Edge')
    const coolTab = filtered.find(([name]) => name === 'CoolTab')
    const others = filtered.filter(([name]) => name !== 'CoolTab').sort((a, b) => a[1] - b[1])
    const sorted = [coolTab, ...others]
    const labels = sorted.map(([name]) => name)
    const values = sorted.map(([, val]) => val)

    return {
        labels,
        datasets: [{
            data: values,
            backgroundColor: labels.map(b => b === 'CoolTab' ? coolTabColor : competitorColor),
            hoverBackgroundColor: labels.map(b => b === 'CoolTab' ? coolTabColorHover : competitorColorHover),
            borderColor: labels.map(b => b === 'CoolTab' ? 'rgba(242,242,240,0.95)' : 'rgba(255,255,255,0.18)'),
            borderWidth: 1,
            borderRadius: 0,
            borderSkipped: false,
            barPercentage: 0.55,
            categoryPercentage: 0.72
        }]
    }
}

const chartData = computed(() => ({
    load: buildBarData(RAW.load, includeEdge.load),
    longTasks: buildBarData(RAW.longTasks, true),
    heap: buildBarData(RAW.heap, includeEdge.heap)
}))

function chartOptions(unit) {
    const mono = "'IBM Plex Mono', ui-monospace, monospace"
    return {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 28, right: 8, left: 4, bottom: 4 } },
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#151517',
                titleColor: '#F2F2F0',
                bodyColor: '#8A8A90',
                borderColor: 'rgba(255,255,255,0.12)',
                borderWidth: 1,
                cornerRadius: 6,
                padding: 12,
                titleFont: { family: mono, size: 11, weight: '500' },
                bodyFont: { family: mono, size: 11 },
                displayColors: false,
                callbacks: {
                    label: (ctx) => `${ctx.parsed.y.toLocaleString()} ${unit}`
                }
            },
            datalabels: {
                color: (ctx) => {
                    const label = ctx.chart.data.labels[ctx.dataIndex]
                    return label === 'CoolTab' ? '#F2F2F0' : 'rgba(255,255,255,0.5)'
                },
                anchor: 'end',
                align: 'end',
                offset: 6,
                font: { size: 11, weight: '500', family: mono },
                formatter: (value) => `${value.toLocaleString()} ${unit}`
            }
        },
        scales: {
            x: {
                grid: { display: true, color: 'rgba(255,255,255,0.04)', drawTicks: false, lineWidth: 1 },
                ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 11, family: mono }, padding: 8 },
                border: { color: 'rgba(255,255,255,0.12)', width: 1 }
            },
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(255,255,255,0.06)', drawTicks: false, lineWidth: 1 },
                ticks: {
                    color: 'rgba(255,255,255,0.35)',
                    font: { size: 10, family: mono },
                    padding: 8,
                    callback: (value) => `${value.toLocaleString()} ${unit}`
                },
                border: { color: 'rgba(255,255,255,0.12)', width: 1, dash: [3, 3] }
            }
        },
        animation: { duration: 500, easing: 'easeOutCubic' }
    }
}

function toggleEdge(key) {
    includeEdge[key] = !includeEdge[key]
}

function scrollTo(id) {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
}
</script>

<style>
/* Hallmark · v2.0.0 · page /#/benchmarks · genre modern-minimal · theme: CoolTab site system, brand kept, tokens from assets/style.css · built: the project · redesign: full, 1 page · shape: header, stat cards, context cards, three charts, footprint strip, full table, methodology */
/* before: Floor 64 FAIL, Reflex 41, WARN 13 · critique: the old page read as a dashboard dump; this one leads with four numbers and lets the table carry the rest */
/* waive 26a focus ring on nav logo and Home link: site wide NavBar chrome, outside this file · waive 73 text under element: same shared nav glow · waive 26b disabled state: the page has no disabled controls · waive F25 on wide table: the dataset table scrolls horizontally by design, first column names each row */
/* dropped handlers: scrollTo context, charts, methodology pills replaced by one Full results action, includeEdge.dom and includeEdge.idleJs toggles gone with the LCP and DOM chart sections, every fact kept in the table and context cards */
/* reworded: hero subtitle and every chart essay cut to one caption, headings tightened for the 12 word and 80 word budgets, figures 274.5 to 274.47 exact, pill repeats of 3.42, 7.73, 275.5 and 1.2% dropped, facts live once in the table */
/* page holds about 480 words where it held 1689, no section of content removed */

:root {
    --bench-line: rgba(255, 255, 255, 0.08);
    --bench-line-soft: rgba(255, 255, 255, 0.06);
    --bench-chip: rgba(255, 255, 255, 0.04);
    --bench-chip-hover: rgba(255, 255, 255, 0.09);
    --bench-focus: rgba(242, 242, 240, 0.9);
    --bench-cooltab-edge: rgba(242, 242, 240, 0.3);
    --bench-card-top: rgba(255, 255, 255, 0.03);
    --bench-best-bg: rgba(255, 255, 255, 0.04);
    --bench-cell: rgba(255, 255, 255, 0.88);
    --bench-best-val: #ffffff;
}
</style>

<style scoped>
.benchmark-page {
    padding-bottom: 96px;
}

/* Header */
.page-header {
    text-align: center;
    padding: 32px 24px 48px;
    max-width: 720px;
    margin: 0 auto;
}

.page-header h1 {
    font-size: clamp(2.5rem, 5vw, 3.5rem);
    font-weight: 500;
    letter-spacing: -0.03em;
    margin-bottom: 16px;
    text-wrap: balance;
}

.page-lede {
    color: var(--text-muted);
    font-size: 1.1rem;
    line-height: 1.7;
    max-width: 560px;
    margin: 0 auto 24px;
    text-wrap: pretty;
}

.quiet-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 12px 20px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: transparent;
    color: var(--text-main);
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 180ms ease, border-color 180ms ease;
}

.quiet-button:hover {
    background: var(--bench-chip-hover);
    border-color: var(--border-hover);
}

.quiet-button:active {
    background: var(--bench-chip);
}

.quiet-button:focus-visible {
    outline: 2px solid var(--bench-focus);
    outline-offset: 2px;
}

/* Headline numbers */
.kpi-section {
    padding-bottom: 80px;
}

.kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
}

.kpi-card {
    padding: 24px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.kpi-value {
    font-family: var(--font-mono);
    font-size: clamp(1.75rem, 2.8vw, 2.25rem);
    font-weight: 500;
    color: var(--text-main);
    line-height: 1.1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
}

.kpi-label {
    font-size: 0.95rem;
    color: var(--text-main);
}

.kpi-sub {
    font-size: 0.8rem;
    color: var(--text-muted);
    line-height: 1.5;
}

/* Shared section rhythm */
.section {
    padding-bottom: 80px;
}

.section h2 {
    font-size: clamp(1.6rem, 3vw, 2rem);
    font-weight: 500;
    letter-spacing: -0.02em;
    margin-bottom: 8px;
    text-wrap: balance;
    overflow-wrap: break-word;
    min-width: 0;
}

.section-sub {
    color: var(--text-muted);
    font-size: 1rem;
    line-height: 1.7;
    max-width: 60ch;
    margin-bottom: 32px;
    text-wrap: pretty;
}

/* Context cards */
.subject-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 24px;
}

.subject-card {
    padding: 24px 20px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.subject-card--cooltab {
    border-color: var(--bench-cooltab-edge);
    background: linear-gradient(180deg, var(--bench-card-top) 0%, var(--bg-surface) 100%);
}

.subject-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
}

.subject-top h3 {
    font-size: 1.05rem;
    overflow-wrap: break-word;
    min-width: 0;
}

.subject-badge {
    font-size: 0.75rem;
    color: var(--text-muted);
    white-space: nowrap;
}

.badge--cooltab {
    color: var(--text-main);
}

.subject-version {
    font-size: 0.8rem;
    color: var(--text-muted);
}

.subject-desc {
    color: var(--text-muted);
    font-size: 0.9rem;
    line-height: 1.6;
    flex: 1;
}

.subject-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    padding-top: 16px;
    border-top: 1px solid var(--bench-line-soft);
}

.subject-stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.stat-k {
    font-size: 0.75rem;
    color: var(--text-muted);
}

.stat-v {
    font-family: var(--font-mono);
    font-size: 0.85rem;
    color: var(--text-main);
    font-variant-numeric: tabular-nums;
}

.takeaway {
    color: var(--text-muted);
    font-size: 1rem;
    line-height: 1.7;
    font-style: italic;
    max-width: 65ch;
    margin: 0 auto;
    text-align: center;
    text-wrap: pretty;
}

.takeaway strong,
.takeaway b {
    color: var(--text-main);
}

/* Charts */
.chart-block {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 32px;
    align-items: center;
    padding-bottom: 48px;
}

.chart-block:last-of-type {
    padding-bottom: 0;
}

.chart-copy h3 {
    font-size: 1.15rem;
    margin-bottom: 8px;
    overflow-wrap: break-word;
    min-width: 0;
}

.chart-caption {
    color: var(--text-muted);
    font-size: 0.95rem;
    line-height: 1.65;
    max-width: 45ch;
    margin-bottom: 16px;
    text-wrap: pretty;
}

.chart-frame {
    height: 340px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 16px;
}

/* Footprint strip */
.footprint-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 24px;
}

.footprint-card {
    padding: 24px 20px;
    background: transparent;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.footprint-value {
    font-family: var(--font-mono);
    font-size: 1.5rem;
    font-weight: 500;
    color: var(--text-main);
    font-variant-numeric: tabular-nums;
}

.footprint-title {
    font-size: 0.95rem;
    color: var(--text-main);
}

.footprint-detail {
    color: var(--text-muted);
    font-size: 0.85rem;
    line-height: 1.6;
}

/* Full dataset table */
.table-wrap {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow-x: auto;
}

.results-table {
    width: 100%;
    border-collapse: collapse;
}

.results-table th,
.results-table td {
    padding: 16px 20px;
    text-align: left;
    border-bottom: 1px solid var(--bench-line-soft);
}

.results-table thead th {
    color: var(--text-muted);
    font-family: var(--font-main);
    font-weight: 400;
    font-size: 0.8rem;
    border-bottom: 1px solid var(--bench-line);
}

.results-table tbody td {
    color: var(--bench-cell);
    font-family: var(--font-mono);
    font-size: 0.85rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.results-table tbody tr:last-child td {
    border-bottom: none;
}

.metric-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.metric-name {
    color: var(--text-main);
    font-family: var(--font-main);
    font-size: 0.95rem;
}

.metric-hint {
    font-family: var(--font-main);
    font-size: 0.8rem;
    color: var(--text-muted);
}

.cooltab-col {
    color: var(--text-main);
}

.best-val {
    color: var(--bench-best-val);
    font-weight: 600;
}

/* Methodology */
.env-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1px;
    background: var(--bench-line);
    border: 1px solid var(--bench-line);
    border-radius: var(--radius);
    overflow: hidden;
    margin-bottom: 24px;
}

.env-item {
    background: var(--bg-surface);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.env-label {
    font-size: 0.8rem;
    color: var(--text-muted);
}

.env-value {
    font-family: var(--font-mono);
    font-size: 0.85rem;
    color: var(--text-main);
}

.method-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 32px;
}

.method-card {
    padding: 24px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
}

.method-card h4 {
    font-size: 1rem;
    margin-bottom: 8px;
}

.method-card p {
    color: var(--text-muted);
    font-size: 0.9rem;
    line-height: 1.65;
}

.method-card code {
    font-family: var(--font-mono);
    font-size: 0.85em;
    padding: 4px 8px;
    border-radius: var(--radius-sm);
    background: var(--bench-chip);
    color: var(--text-main);
}

.repo-link {
    color: var(--text-main);
    font-size: 0.95rem;
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-color: var(--border-hover);
}

.repo-link:hover {
    text-decoration-color: var(--text-main);
}

.repo-link:focus-visible {
    outline: 2px solid var(--bench-focus);
    outline-offset: 2px;
}

/* Motion safety */
@media (prefers-reduced-motion: reduce) {
    .benchmark-page *,
    .benchmark-page *::before,
    .benchmark-page *::after {
        transition: none !important;
        animation: none !important;
        scroll-behavior: auto !important;
    }
}

/* Responsive */
@media (max-width: 1024px) {
    .kpi-grid,
    .subject-grid,
    .footprint-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .chart-block {
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
    }

    .chart-frame {
        height: 300px;
    }

    .env-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 680px) {
    .page-header {
        padding-top: 64px;
    }

    .kpi-grid,
    .subject-grid,
    .footprint-grid,
    .method-grid,
    .env-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .results-table th,
    .results-table td {
        padding: 12px;
    }
}
</style>
