import { PageHeader } from "@/components/PageHeader";
import { PlaceEditor } from "@/components/explore/PlaceEditor";

export const metadata = { title: "Add place" };

export default function NewPlacePage() {
  return <><PageHeader eyebrow="Admin" title="Add a place" /><section className="container mt-8 max-w-4xl"><PlaceEditor /></section></>;
}
