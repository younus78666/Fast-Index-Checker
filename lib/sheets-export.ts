import { google } from "googleapis";
import type { OAuth2Client } from "google-auth-library";
import type { InspectionResult } from "./url-inspector";

export async function exportToSheets(
  auth: OAuth2Client,
  results: InspectionResult[],
  title?: string
): Promise<string> {
  const sheets = google.sheets({ version: "v4", auth });

  const spreadsheetTitle = title || `Index Check - ${new Date().toLocaleDateString()}`;

  // Create spreadsheet
  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title: spreadsheetTitle },
      sheets: [
        {
          properties: {
            title: "Results",
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  // Prepare data
  const indexed = results.filter((r) => r.verdict === "PASS").length;
  const notIndexed = results.filter((r) => r.verdict !== "PASS" && !r.error).length;
  const errors = results.filter((r) => r.error).length;

  const headers = [
    "URL",
    "Status",
    "Verdict",
    "Coverage State",
    "Indexing State",
    "Last Crawl",
    "Crawlable",
    "Robots.txt",
    "Error",
  ];

  const rows = results.map((r) => [
    r.url,
    r.verdict === "PASS" ? "Indexed" : r.error ? "Error" : "Not Indexed",
    r.verdict,
    r.coverageState,
    r.indexingState,
    r.lastCrawlTime || "N/A",
    r.crawlable ? "Yes" : "No",
    r.robotsTxtState,
    r.error || "",
  ]);

  // Write data
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "Results!A1",
    valueInputOption: "RAW",
    requestBody: {
      values: [headers, ...rows],
    },
  });

  // Format: bold headers, color-code status column, auto-resize
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        // Bold headers
        {
          repeatCell: {
            range: { sheetId: 0, startRowIndex: 0, endRowIndex: 1 },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true },
                backgroundColor: { red: 0.2, green: 0.2, blue: 0.3 },
              },
            },
            fields: "userEnteredFormat(textFormat,backgroundColor)",
          },
        },
        // Green for "Indexed" rows
        ...results
          .map((r, i) => ({ r, i }))
          .filter(({ r }) => r.verdict === "PASS")
          .map(({ i }) => ({
            repeatCell: {
              range: { sheetId: 0, startRowIndex: i + 1, endRowIndex: i + 2, startColumnIndex: 1, endColumnIndex: 2 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.85, green: 0.95, blue: 0.85 },
                },
              },
              fields: "userEnteredFormat.backgroundColor",
            },
          })),
        // Red for "Not Indexed" rows
        ...results
          .map((r, i) => ({ r, i }))
          .filter(({ r }) => r.verdict !== "PASS" && !r.error)
          .map(({ i }) => ({
            repeatCell: {
              range: { sheetId: 0, startRowIndex: i + 1, endRowIndex: i + 2, startColumnIndex: 1, endColumnIndex: 2 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.95, green: 0.85, blue: 0.85 },
                },
              },
              fields: "userEnteredFormat.backgroundColor",
            },
          })),
        // Auto-resize columns
        {
          autoResizeDimensions: {
            dimensions: { sheetId: 0, dimension: "COLUMNS", startIndex: 0, endIndex: 9 },
          },
        },
      ],
    },
  });

  // Add summary row at the top of a new "Summary" sheet
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        { addSheet: { properties: { title: "Summary", index: 0 } } },
      ],
    },
  });

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "Summary!A1",
    valueInputOption: "RAW",
    requestBody: {
      values: [
        ["Metric", "Count", "Percentage"],
        ["Total URLs", results.length, "100%"],
        ["Indexed", indexed, `${((indexed / results.length) * 100).toFixed(1)}%`],
        ["Not Indexed", notIndexed, `${((notIndexed / results.length) * 100).toFixed(1)}%`],
        ["Errors", errors, `${((errors / results.length) * 100).toFixed(1)}%`],
        [],
        ["Generated", new Date().toISOString()],
      ],
    },
  });

  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}
