import type { Metadata } from "next";

// Configure an explicit public origin. Never build canonical links from the Host header.
export function pageMetadata(
  path: string,
  title: string,
  description: string,
  filtered = false,
): Metadata {
  const origin = process.env.SITE_URL;
  const url = origin ? new URL(path, origin) : undefined;
  return {
    title,
    description,
    robots: { index: Boolean(url) && !filtered, follow: true },
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: "Seats", title, description, url },
  };
}
