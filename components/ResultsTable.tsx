"use client";

import { useState } from "react";
import type { InspectionResult } from "@/lib/url-inspector";

interface ResultsTableProps {
  results: InspectionResult[];
}

type Filter = "all" | "indexed" | "not_indexed" | "errors";

export default function ResultsTable({ results }: ResultsTableProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  if (results.length === 0) return null;

  const filtered = results.filter((r) => {
    const matchesSearch = r.url.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    switch (filter) {
      case "indexed":
        return r.verdict === "PASS";
      case "not_indexed":
        return r.verdict !== "PASS" && !r.error;
      case "errors":
        return !!r.error;
      default:
        return true;
    }
  });

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: results.length },
    { key: "indexed", label: "Indexed", count: results.filter((r) => r.verdict === "PASS").length },
    { key: "not_indexed", label: "Not Indexed", count: results.filter((r) => r.verdict !== "PASS" && !r.error).length },
    { key: "errors", label: "Errors", count: results.filter((r) => r.error).length },
  ];

  const getStatusBadge = (r: InspectionResult) => {
    if (r.error) {
      return <span className="px-2 py-1 text-xs rounded-full bg-yellow-900/50 text-yellow-400">Error</span>;
    }
    if (r.verdict === "PASS") {
      return <span className="px-2 py-1 text-xs rounded-full bg-green-900/50 text-green-400">Indexed</span>;
    }
    return <span className="px-2 py-1 text-xs rounded-full bg-red-900/50 text-red-400">Not Indexed</span>;
  };

  return (
    <div className="w-full">
      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === f.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search URLs..."
          className="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-800/80">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">#</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">URL</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Coverage</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Last Crawl</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filtered.map((r, i) => (
              <tr key={r.url} className="hover:bg-gray-800/50 transition-colors">
                <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                <td className="px-4 py-3 text-gray-300 max-w-md truncate" title={r.url}>
                  {r.url}
                </td>
                <td className="px-4 py-3">{getStatusBadge(r)}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{r.coverageState}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">
                  {r.lastCrawlTime
                    ? new Date(r.lastCrawlTime).toLocaleDateString()
                    : "N/A"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-8 text-gray-500">No results match your filter</div>
        )}
      </div>

      <p className="mt-2 text-xs text-gray-500">
        Showing {filtered.length} of {results.length} results
      </p>
    </div>
  );
}
