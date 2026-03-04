"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import SitemapInput from "@/components/SitemapInput";
import ProgressBar from "@/components/ProgressBar";
import StatsCards from "@/components/StatsCards";
import ResultsTable from "@/components/ResultsTable";
import type { InspectionResult } from "@/lib/url-inspector";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [urls, setUrls] = useState<string[]>([]);
  const [results, setResults] = useState<InspectionResult[]>([]);
  const [progress, setProgress] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  // Check auth status on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "success") {
      setIsAuthenticated(true);
      window.history.replaceState({}, "", "/");
    }
    // Also check cookie presence via a simple ping
    fetch("/api/auth/callback", { method: "HEAD" }).catch(() => {});
  }, []);

  const startInspection = useCallback(async () => {
    setResults([]);
    setProgress(0);
    setIsRunning(true);
    setSheetUrl(null);
    setElapsedTime(0);
    startTimeRef.current = Date.now();

    timerRef.current = setInterval(() => {
      setElapsedTime(Date.now() - startTimeRef.current);
    }, 1000);

    try {
      const res = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });

      if (!res.ok) {
        throw new Error("Inspection failed");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No response stream");

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const data = line.replace(/^data: /, "").trim();
          if (!data || data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.result) {
              setResults((prev) => [...prev, parsed.result]);
              setProgress(parsed.progress);
            }
          } catch {
            // Skip malformed lines
          }
        }
      }
    } catch (err) {
      console.error("Inspection error:", err);
    } finally {
      setIsRunning(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setElapsedTime(Date.now() - startTimeRef.current);
    }
  }, [urls]);

  const exportToSheets = useCallback(async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/export/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results }),
      });

      const data = await res.json();
      if (data.url) {
        setSheetUrl(data.url);
      }
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setIsExporting(false);
    }
  }, [results]);

  const handleUrlsParsed = (parsedUrls: string[]) => {
    setUrls(parsedUrls);
    setResults([]);
    setProgress(0);
    setSheetUrl(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Fast Index Checker</h1>
          <p className="text-gray-400 mt-1">
            Check Google indexation for 1000+ URLs in minutes
          </p>
        </div>
        <GoogleAuthButton isAuthenticated={isAuthenticated} />
      </div>

      {/* Auth Warning */}
      {!isAuthenticated && (
        <div className="mb-6 p-4 bg-yellow-900/30 border border-yellow-700 rounded-lg text-yellow-300 text-sm">
          Connect your Google account first. You need Search Console access for the site you want to check.
        </div>
      )}

      {/* Sitemap Input */}
      <div className="mb-6">
        <SitemapInput onUrlsParsed={handleUrlsParsed} disabled={!isAuthenticated} />
      </div>

      {/* URL Preview & Start Button */}
      {urls.length > 0 && !isRunning && results.length === 0 && (
        <div className="mb-6 p-4 bg-gray-800/50 border border-gray-700 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">
                Found {urls.length.toLocaleString()} URLs
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Preview: {urls[0]}
                {urls.length > 1 && ` ... and ${urls.length - 1} more`}
              </p>
            </div>
            <button
              onClick={startInspection}
              className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              Start Inspection
            </button>
          </div>
        </div>
      )}

      {/* Progress */}
      {(isRunning || results.length > 0) && (
        <div className="mb-6">
          <ProgressBar progress={progress} total={urls.length} isRunning={isRunning} />
        </div>
      )}

      {/* Stats */}
      {(isRunning || results.length > 0) && (
        <div className="mb-6">
          <StatsCards
            results={results}
            total={urls.length}
            progress={progress}
            isRunning={isRunning}
            elapsedTime={elapsedTime}
          />
        </div>
      )}

      {/* Export Button */}
      {results.length > 0 && !isRunning && (
        <div className="mb-6 flex items-center gap-4">
          <button
            onClick={exportToSheets}
            disabled={isExporting}
            className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isExporting ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Exporting...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Export to Google Sheets
              </>
            )}
          </button>
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline"
            >
              Open Google Sheet
            </a>
          )}
        </div>
      )}

      {/* Results Table */}
      <ResultsTable results={results} />
    </div>
  );
}
