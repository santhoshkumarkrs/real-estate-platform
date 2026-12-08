import type { MetadataRoute } from "next";
import { serverFetch } from "@/lib/server-api";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/properties`, changeFrequency: "hourly", priority: 0.9 },
  ];

  try {
    const res = await serverFetch<{ data: { id: number; updated_at: string }[] }>("/properties/meta/sitemap", 3600);
    const pages = (res?.data ?? []).map((p) => ({
      url: `${SITE_URL}/properties/${p.id}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
    return [...staticPages, ...pages];
  } catch {
    return staticPages; // API unavailable at build time: still serve a valid sitemap
  }
}
