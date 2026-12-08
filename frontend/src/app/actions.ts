"use server";

import { revalidatePath, revalidateTag } from "next/cache";

/**
 * Drops every cached listing page after a create / edit / delete:
 *  - the data cache (all fetches tagged "properties")
 *  - the full-route cache (home, search results, detail pages)
 *  - the browser-side router cache, so back/forward and <Link> never show old results
 */
export async function revalidateListings() {
  revalidateTag("properties");
  revalidatePath("/", "layout");
}
