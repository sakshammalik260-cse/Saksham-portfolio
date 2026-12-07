import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

export const metadata: Metadata = {
  title: "Saksham Malik — Full-Stack Developer",
  description:
    "Full-stack developer and aspiring AI/ML engineer in Bengaluru. Learn relentlessly. Build intentionally. Engineer for impact.",
  // This is a local foundation preview; enable indexing only after content review.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div id="top" />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
