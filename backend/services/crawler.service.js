import axios from "axios";
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import https from "node:https";
import http from "node:http";
import ipaddr from "ipaddr.js";
import robotsParser from "robots-parser";

const MAX_PAGES = 40;
const MAX_DEPTH = 3;
const TIMEOUT = 10000;
const USER_AGENT = "ChatPlugBot";

// Validate website URL
function validateUrl(value) {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid URL protocol");
    }

    if (url.port || url.username || url.password) {
        throw new Error("URL credentials are not allowed");
    }

    url.hash = "";

    return url;
}

// Prevent access to private networks
async function safeLookup(hostname, options, callback) {
    try {
        const addresses = await dns.lookup(hostname, {
            all: true
        });

        if (!addresses.length) {
            throw new Error("No DNS addresses found");
        }

        for (const { address } of addresses) {
            const ip = ipaddr.process(address);

            if (ip.range() !== "unicast" || (ip.kind() === "ipv6" && !ip.match(ipaddr.parse("2000::"),3))) {
                throw new Error("Private network access blocked");
            }
        }

        const selected = addresses[0];

        if (options.all) {
            callback(null, addresses);
        } else {
            callback(null, selected.address, selected.family);
        }

    } catch (error) {
        callback(error);
    }
}

const client = axios.create({
    timeout: TIMEOUT,
    maxRedirects: 0,
    maxContentLength: 2 * 1024 * 1024,
    proxy: false,

    httpAgent: new http.Agent({
        lookup: safeLookup
    }),

    httpsAgent: new https.Agent({
        lookup: safeLookup
    }),

    headers: {
        "User-Agent": USER_AGENT
    }
});

// Fetch public website content
export async function fetchPage(value) {
    const url = validateUrl(value);

    const hostname = url.hostname.replace(/^\[|\]$/g, "");

    if (
        ipaddr.isValid(hostname) &&
        (ipaddr.process(hostname).range() !== "unicast" || (ipaddr.process(hostname).kind() === "ipv6" && !ipaddr.process(hostname).match(ipaddr.parse("2000::"),3)))
    ) {
        throw new Error("Private network access blocked");
    }

    return client.get(url.href);
}

// Extract meaningful content
function extractContent(html, pageUrl) {
    const $ = cheerio.load(html);

    const title = $("title").text().trim();

    const links = [];

    $("a[href]").each((_, element) => {
        try {
            const href = $(element).attr("href");

            const url = validateUrl(
                new URL(href, pageUrl).href
            );

            if (url.origin === new URL(pageUrl).origin) {
                url.search = "";
                links.push(url.href);
            }

        } catch {
            // Ignore invalid links
        }
    });

    $(
        "script, style, noscript, iframe, svg, nav, footer, header, form"
    ).remove();

    $("h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,div,section,article,br").each((_, el) => { $(el).append(" "); });
    const text = $("body")
        .text()
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 30000);

    return {
        title,
        text,
        links: [...new Set(links)]
    };
}

// Main website crawler
export async function crawlWebsite(websiteUrl) {

    const startUrl = validateUrl(websiteUrl);

    const visited = new Set();
    const pages = [];

    const queue = [{
        url: startUrl.href,
        depth: 0
    }];

    // Check robots.txt
    const robotsUrl = `${startUrl.origin}/robots.txt`;

    let robots;

    try {
        const response = await fetchPage(robotsUrl);

        robots = robotsParser(
            robotsUrl,
            String(response.data)
        );

    } catch (error) {
        if (error.response?.status === 404) {
            robots = robotsParser(robotsUrl, "");
        } else {
            throw new Error("Unable to verify robots.txt");
        }
    }

    // Optional standard sitemap, bounded and restricted to the verified origin.
    try {
        const response = await fetchPage(startUrl.origin + "/sitemap.xml");
        const xml = cheerio.load(String(response.data), { xmlMode: true });
        xml("url > loc").slice(0, MAX_PAGES).each((_, el) => {
            try {
                const url = validateUrl(xml(el).text().trim());
                if (url.origin === startUrl.origin && !url.search && !queue.some(q => q.url === url.href)) queue.push({url:url.href,depth:0});
            } catch { /* Ignore invalid sitemap entries. */ }
        });
    } catch { /* A sitemap is optional. */ }

    while (queue.length && visited.size < MAX_PAGES) {

        const { url, depth } = queue.shift();

        if (
            visited.has(url) ||
            depth > MAX_DEPTH
        ) {
            continue;
        }

        visited.add(url);

        if (robots.isAllowed(url, USER_AGENT) === false) {
            continue;
        }

        try {
            console.log("Crawling:", url);

            const response = await fetchPage(url);

            const contentType =
                response.headers["content-type"] || "";

            if (!contentType.includes("text/html")) {
                continue;
            }

            const { title, text, links } =
                extractContent(response.data, url);

            if (text.length > 20) {
                pages.push({
                    url,
                    title,
                    content: text,
                    crawledAt: new Date()
                });
            }

            for (const link of links) {
                if (
                    !visited.has(link) &&
                    depth < MAX_DEPTH &&
                    queue.length < 100
                ) {
                    queue.push({
                        url: link,
                        depth: depth + 1
                    });
                }
            }

        } catch (error) {
            console.error(
                "Crawl failed:",
                url,
                error.message
            );
        }
    }

    return {
        website: startUrl.origin,
        totalPages: pages.length,
        pages
    };
}