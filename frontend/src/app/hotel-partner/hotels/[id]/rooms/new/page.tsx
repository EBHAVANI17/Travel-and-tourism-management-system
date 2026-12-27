import { PageHeader } from "@/components/PageHeader";
import { RoomEditor } from "@/components/stays/RoomEditor";

export const metadata = { title: "Add a room" };

export default function NewRoomPage({ params, searchParams }: { params: { id: string }; searchParams: { first?: string } }) {
  return (
    <>
      <PageHeader eyebrow="Hotel console" title={<>Add a <span className="text-moss">room</span></>}
        text={searchParams.first ? "Your property is saved. Now add each room type: one entry per type, with how many you have." : "One entry per room type, with how many you have."} />
      <section className="container mt-8 max-w-3xl"><RoomEditor hotelId={params.id} /></section>
    </>
  );
}
