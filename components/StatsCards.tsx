"use client";

import type { InspectionResult } from "@/lib/url-inspector";

interface StatsCardsProps {
  results: InspectionResult[];
  total: number;
  progress: number;
  isRunning: boolean;
  elapsedTime: number;
}

export default function StatsCards({ results, total, progress, isRunning, elapsedTime }: StatsCardsProps) {
  const indexed = results.filter((r) => r.verdict === "PASS").length;
  const notIndexed = results.filter((r) => r.verdict !== "PASS" && !r.error).length;
  const errors = results.filter((r) => r.error).length;

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`;
  };

  const rate = elapsedTime > 0 ? ((progress / (elapsedTime / 1000)) * 60).toFixed(0) : "0";
  const eta =
    isRunning && progress > 0
      ? formatTime(((total - progress) / (progress / elapsedTime)) * 1000)
      : "--";

  const cards = [
    { label: "Total URLs", value: total, color: "text-white", bg: "bg-gray-800" },
    { label: "Indexed", value: indexed, color: "text-green-400", bg: "bg-green-900/30" },
    { label: "Not Indexed", value: notIndexed, color: "text-red-400", bg: "bg-red-900/30" },
    { label: "Errors", value: errors, color: "text-yellow-400", bg: "bg-yellow-900/30" },
    { label: "Rate", value: `${rate}/min`, color: "text-blue-400", bg: "bg-blue-900/30" },
    { label: "ETA", value: eta, color: "text-purple-400", bg: "bg-purple-900/30" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => (
        <div key={card.label} className={`${card.bg} border border-gray-700 rounded-lg p-4`}>
          <p className="text-xs text-gray-400 uppercase tracking-wider">{card.label}</p>
          <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
