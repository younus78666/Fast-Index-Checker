import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fast Index Checker",
  description: "Check Google indexation status for your sitemap URLs in minutes",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
