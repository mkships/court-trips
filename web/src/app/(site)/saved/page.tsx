import type { Metadata } from "next";
import { CONTAINER } from "@/components/Browse";
import { SavedTrips } from "@/components/SavedTrips";
import { withBrand } from "@/lib/seo";

// The list is the visitor's own (it lives in their browser), so there's nothing here for a search engine.
export const metadata: Metadata = {
  title: withBrand("Saved trips"),
  description: "The trips you've saved on Court Trips.",
  alternates: { canonical: "/saved" },
  robots: { index: false, follow: true },
};

export default function SavedPage() {
  return (
    <main className={CONTAINER}>
      <SavedTrips />
    </main>
  );
}
