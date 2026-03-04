import { google } from "googleapis";
import type { OAuth2Client } from "google-auth-library";

export interface InspectionResult {
  url: string;
  verdict: "PASS" | "NEUTRAL" | "FAIL" | "VERDICT_UNSPECIFIED";
  coverageState: string;
  indexingState: string;
  lastCrawlTime: string | null;
  crawlable: boolean;
  robotsTxtState: string;
  error?: string;
}

function getSiteUrl(url: string): string {
  const parsed = new URL(url);
  return `${parsed.protocol}//${parsed.host}/`;
}

async function inspectSingleUrl(
  auth: OAuth2Client,
  url: string,
  siteUrl: string
): Promise<InspectionResult> {
  const searchconsole = google.searchconsole({ version: "v1", auth });

  try {
    const res = await searchconsole.urlInspection.index.inspect({
      requestBody: {
        inspectionUrl: url,
        siteUrl: siteUrl,
      },
    });

    const result = res.data.inspectionResult;
    const indexStatus = result?.indexStatusResult;

    return {
      url,
      verdict: (indexStatus?.verdict as InspectionResult["verdict"]) || "VERDICT_UNSPECIFIED",
      coverageState: indexStatus?.coverageState || "Unknown",
      indexingState: indexStatus?.indexingState || "Unknown",
      lastCrawlTime: indexStatus?.lastCrawlTime || null,
      crawlable: indexStatus?.robotsTxtState === "ALLOWED",
      robotsTxtState: indexStatus?.robotsTxtState || "Unknown",
    };
  } catch (e: unknown) {
    const error = e as { message?: string; code?: number };
    return {
      url,
      verdict: "VERDICT_UNSPECIFIED",
      coverageState: "Error",
      indexingState: "Error",
      lastCrawlTime: null,
      crawlable: false,
      robotsTxtState: "Unknown",
      error: error.message || "Unknown error",
    };
  }
}

export async function* inspectUrls(
  auth: OAuth2Client,
  urls: string[],
  concurrency: number = 10
): AsyncGenerator<{ result: InspectionResult; progress: number; total: number }> {
  const siteUrl = getSiteUrl(urls[0]);
  const total = urls.length;
  let completed = 0;

  // Process in batches with concurrency limit
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      batch.map((url) => inspectSingleUrl(auth, url, siteUrl))
    );

    for (const result of results) {
      completed++;
      const inspectionResult =
        result.status === "fulfilled"
          ? result.value
          : {
              url: urls[i + results.indexOf(result)],
              verdict: "VERDICT_UNSPECIFIED" as const,
              coverageState: "Error",
              indexingState: "Error",
              lastCrawlTime: null,
              crawlable: false,
              robotsTxtState: "Unknown",
              error: "Promise rejected",
            };

      yield { result: inspectionResult, progress: completed, total };
    }

    // Small delay between batches to respect rate limits
    if (i + concurrency < urls.length) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}
