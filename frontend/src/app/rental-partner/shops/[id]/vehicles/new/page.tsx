import { PageHeader } from "@/components/PageHeader";
import { VehicleEditor } from "@/components/rentals/VehicleEditor";

export const metadata = { title: "Add a vehicle" };

export default function NewVehiclePage({ params, searchParams }: { params: { id: string }; searchParams: { first?: string } }) {
  return (
    <>
      <PageHeader eyebrow="Rental console" title={<>Add a <span className="text-moss">vehicle</span></>}
        text={searchParams.first ? "Your shop is saved. Now add what you rent: one entry per model, with how many you have." : "One entry per model, with how many you have."} />
      <section className="container mt-8 max-w-3xl"><VehicleEditor shopId={params.id} /></section>
    </>
  );
}
