import { PageHeader } from "@/components/PageHeader";
import { HotelEditor } from "@/components/stays/HotelEditor";

export const metadata = { title: "Add a property" };

export default function NewHotelPage() {
  return (
    <>
      <PageHeader eyebrow="Hotel console" title={<>Add a <span className="text-moss">property</span></>}
        text="Hotel, homestay, hostel or resort. Put it on the map, then add your rooms and prices." />
      <section className="container mt-8 max-w-3xl"><HotelEditor /></section>
    </>
  );
}
