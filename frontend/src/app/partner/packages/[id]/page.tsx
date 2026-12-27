import { PageHeader } from "@/components/PageHeader";
import { PackageEditor } from "@/components/PackageEditor";

export const metadata = { title: "Edit package" };

export default function EditPackagePage({ params }: { params: { id: string } }) {
  return <><PageHeader eyebrow="Partner console" title="Edit package" /><section className="container mt-8 max-w-4xl"><PackageEditor id={params.id} /></section></>;
}
