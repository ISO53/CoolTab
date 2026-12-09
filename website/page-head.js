// Writes the part of each page's <head> that differs from page to page, using
// the wording in src/routes.js. Tags that are the same on every page stay in
// index.html.
import {routes, pageUrl} from "./src/routes.js";
import {faqs} from "./src/data/faqs.js";

const escapeHtml = (text) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

const jsonLd = (data) =>
    `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;

// The FAQ shown on the homepage, so search engines can show the same questions.
const faqData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {"@type": "Answer", text: faq.answer},
    })),
};

export function renderHead(route) {
    const url = pageUrl(route.path);
    const twitterDescription = route.twitterDescription || route.description;

    return [
        route.faq ? jsonLd(faqData) : "",
        `<title>${escapeHtml(route.title)}</title>`,
        `<meta name="description" content="${escapeHtml(route.description)}" />`,
        `<meta name="robots" content="${route.noindex ? "noindex, nofollow" : "index, follow"}" />`,
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
        `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
        `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`,
        `<meta name="twitter:description" content="${escapeHtml(twitterDescription)}" />`,
    ]
        .filter(Boolean)
        .join("\n    ");
}

// Puts a page's tags at the end of the <head> in the given HTML. index.html
// needs nothing special for this, so it can be edited freely.
export function withPageHead(html, route) {
    if (!html.includes("</head>")) {
        throw new Error("index.html has no </head> to put the page tags into");
    }
    return html.replace("</head>", () => `\n    ${renderHead(route)}\n</head>`);
}

// Only pages that search engines are allowed to show belong in the sitemap.
export function renderSitemap() {
    const lastmod = new Date().toISOString().slice(0, 10);
    const pages = routes.filter((route) => !route.noindex);

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...pages.map(
            (route) => `  <url>\n    <loc>${pageUrl(route.path)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
        ),
        "</urlset>",
        "",
    ].join("\n");
}
