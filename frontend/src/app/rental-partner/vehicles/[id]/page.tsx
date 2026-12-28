import { PageHeader } from "@/components/PageHeader";
import { VehicleEditor } from "@/components/rentals/VehicleEditor";

export const metadata = { title: "Edit vehicle" };

export default function EditVehiclePage({ params }: { params: { id: string } }) {
  return (
    <>
      <PageHeader eyebrow="Rental console" title={<>Edit <em>vehicle</em></>} />
      <section className="container mt-8 max-w-3xl"><VehicleEditor id={params.id} /></section>
    </>
  );
}
