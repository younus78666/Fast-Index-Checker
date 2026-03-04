import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({
  ignoreAttributes: false,
  isArray: (name) => name === "url" || name === "sitemap",
});

export interface SitemapResult {
  urls: string[];
  errors: string[];
}

async function fetchXml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "FastIndexChecker/1.0" },
  });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.text();
}

function extractUrls(xml: string): string[] {
  const parsed = parser.parse(xml);
  const urlset = parsed.urlset;
  if (!urlset?.url) return [];
  return urlset.url.map((u: { loc: string }) => u.loc).filter(Boolean);
}

function extractSitemapLinks(xml: string): string[] {
  const parsed = parser.parse(xml);
  const index = parsed.sitemapindex;
  if (!index?.sitemap) return [];
  return index.sitemap.map((s: { loc: string }) => s.loc).filter(Boolean);
}

export async function parseSitemap(sitemapUrl: string): Promise<SitemapResult> {
  const urls: string[] = [];
  const errors: string[] = [];

  try {
    const xml = await fetchXml(sitemapUrl);

    // Check if it's a sitemap index
    const sitemapLinks = extractSitemapLinks(xml);

    if (sitemapLinks.length > 0) {
      // It's a sitemap index — fetch each child sitemap in parallel (batches of 5)
      for (let i = 0; i < sitemapLinks.length; i += 5) {
        const batch = sitemapLinks.slice(i, i + 5);
        const results = await Promise.allSettled(
          batch.map(async (link) => {
            try {
              const childXml = await fetchXml(link);
              return extractUrls(childXml);
            } catch (e) {
              errors.push(`Failed to parse ${link}: ${(e as Error).message}`);
              return [];
            }
          })
        );
        for (const result of results) {
          if (result.status === "fulfilled") {
            urls.push(...result.value);
          }
        }
      }
    } else {
      // It's a regular sitemap
      urls.push(...extractUrls(xml));
    }
  } catch (e) {
    errors.push(`Failed to fetch sitemap: ${(e as Error).message}`);
  }

  return { urls, errors };
}
