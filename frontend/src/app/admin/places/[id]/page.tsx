import { PageHeader } from "@/components/PageHeader";
import { PlaceEditor } from "@/components/explore/PlaceEditor";

export const metadata = { title: "Edit place" };

export default function EditPlacePage({ params }: { params: { id: string } }) {
  return <><PageHeader eyebrow="Admin" title="Edit place" /><section className="container mt-8 max-w-4xl"><PlaceEditor id={params.id} /></section></>;
}
