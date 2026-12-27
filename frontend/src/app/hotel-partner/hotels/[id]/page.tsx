import { PageHeader } from "@/components/PageHeader";
import { HotelEditor } from "@/components/stays/HotelEditor";

export const metadata = { title: "Edit property" };

export default function EditHotelPage({ params }: { params: { id: string } }) {
  return (
    <>
      <PageHeader eyebrow="Hotel console" title={<>Edit <span className="text-moss">property</span></>} />
      <section className="container mt-8 max-w-3xl"><HotelEditor id={params.id} /></section>
    </>
  );
}
