import type { NextRequest } from "next/server";
import { getHomeData } from "@/lib/db";
import { groupTrips } from "@/lib/tiles";

// The cards for a visitor's saved trips (/saved): ?t=slug&t=slug. Their list lives in their browser, so
// the page asks for just those. A trip that's no longer listed is left out.
export async function GET(request: NextRequest) {
  const slugs = new Set(request.nextUrl.searchParams.getAll("t"));
  const { listings } = await getHomeData();
  return Response.json(groupTrips(listings.filter((l) => slugs.has(l.programSlug))), { headers: { "x-robots-tag": "noindex" } });
}
