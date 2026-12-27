import { PageHeader } from "@/components/PageHeader";
import { PackageEditor } from "@/components/PackageEditor";

export const metadata = { title: "New package" };

export default function NewPackagePage() {
  return <><PageHeader eyebrow="Partner console" title="New package" /><section className="container mt-8 max-w-4xl"><PackageEditor /></section></>;
}
