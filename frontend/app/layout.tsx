import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "CMMS Platform",
  description: "CMMS landing site and operations dashboard for maintenance teams",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
