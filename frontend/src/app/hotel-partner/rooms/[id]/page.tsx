import { PageHeader } from "@/components/PageHeader";
import { RoomEditor } from "@/components/stays/RoomEditor";

export const metadata = { title: "Edit room" };

export default function EditRoomPage({ params }: { params: { id: string } }) {
  return (
    <>
      <PageHeader eyebrow="Hotel console" title={<>Edit <span className="text-moss">room</span></>} />
      <section className="container mt-8 max-w-3xl"><RoomEditor id={params.id} /></section>
    </>
  );
}
