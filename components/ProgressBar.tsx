"use client";

interface ProgressBarProps {
  progress: number;
  total: number;
  isRunning: boolean;
}

export default function ProgressBar({ progress, total, isRunning }: ProgressBarProps) {
  const percentage = total > 0 ? Math.round((progress / total) * 100) : 0;

  if (!isRunning && progress === 0) return null;

  return (
    <div className="w-full">
      <div className="flex justify-between text-sm text-gray-400 mb-1">
        <span>
          {isRunning ? "Inspecting URLs..." : "Inspection Complete"}
        </span>
        <span>
          {progress} / {total} ({percentage}%)
        </span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isRunning
              ? "bg-gradient-to-r from-blue-500 to-blue-400"
              : "bg-gradient-to-r from-green-500 to-green-400"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
