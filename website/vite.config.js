import {defineConfig} from "vite";
import vue from "@vitejs/plugin-vue";
import {fileURLToPath, URL} from "node:url";
import fs from "node:fs";
import path from "node:path";
import {routes} from "./src/routes.js";
import {renderSitemap, withPageHead} from "./page-head.js";

const distDir = fileURLToPath(new URL("./dist", import.meta.url));

// Adds the homepage's title, description and structured data to the page for
// the dev server. A build writes them per page below.
function pageHead() {
    return {
        name: "cooltab-page-head",
        apply: "serve",
        transformIndexHtml: {
            order: "pre",
            handler(html) {
                return withPageHead(html, routes[0]);
            },
        },
    };
}

// After the build, turns the finished index.html into one HTML file per page
// (style/index.html, benchmarks/index.html, ...) with its own title and
// description, so every page has an address search engines can list on its
// own. The sitemap is written from the same page list.
function pageFiles() {
    return {
        name: "cooltab-page-files",
        apply: "build",
        closeBundle() {
            const built = fs.readFileSync(path.join(distDir, "index.html"), "utf8");

            for (const route of routes) {
                const file = route.path === "/" ? "index.html" : `${route.path.slice(1)}/index.html`;
                const target = path.join(distDir, file);
                fs.mkdirSync(path.dirname(target), {recursive: true});
                fs.writeFileSync(target, withPageHead(built, route));
            }

            fs.writeFileSync(path.join(distDir, "sitemap.xml"), renderSitemap());
        },
    };
}

// https://vite.dev/config/
export default defineConfig({
    plugins: [vue(), pageHead(), pageFiles()],
    base: "/CoolTab/",
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
});
