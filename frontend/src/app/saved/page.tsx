import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { SavedList } from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

export default function SavedPage() {
  return <><PageHeader eyebrow="Saved" title={<>Trips and stays you <em>love</em></>} text="Kept on this device only. Prices are from when you saved them, so open one to see today's price." /><SavedList /></>;
}
