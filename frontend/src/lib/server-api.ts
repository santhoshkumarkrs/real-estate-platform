/** Fetch helper for Server Components (SSR / ISR). Runs on the Next.js server only. */
const SERVER_API = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export async function serverFetch<T>(path: string, revalidate = 60): Promise<T | null> {
  const res = await fetch(`${SERVER_API}${path}`, { next: { revalidate, tags: ["properties"] } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API request failed (${res.status}) for ${path}`);
  return res.json() as Promise<T>;
}
