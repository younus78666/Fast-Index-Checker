import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthenticatedClient } from "@/lib/google-auth";
import { exportToSheets } from "@/lib/sheets-export";

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("google_access_token")?.value;
  const refreshToken = cookieStore.get("google_refresh_token")?.value;

  if (!accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { results, title } = await request.json();

    if (!results || !Array.isArray(results)) {
      return NextResponse.json({ error: "No results provided" }, { status: 400 });
    }

    const auth = getAuthenticatedClient(accessToken, refreshToken);
    const sheetUrl = await exportToSheets(auth, results, title);

    return NextResponse.json({ url: sheetUrl });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message || "Export failed" },
      { status: 500 }
    );
  }
}
