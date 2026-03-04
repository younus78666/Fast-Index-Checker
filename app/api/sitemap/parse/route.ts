import { NextRequest, NextResponse } from "next/server";
import { parseSitemap } from "@/lib/sitemap-parser";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: "Sitemap URL is required" }, { status: 400 });
    }

    // Validate URL
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }

    const result = await parseSitemap(url);

    return NextResponse.json({
      urls: result.urls,
      count: result.urls.length,
      errors: result.errors,
    });
  } catch {
    return NextResponse.json({ error: "Failed to parse sitemap" }, { status: 500 });
  }
}
