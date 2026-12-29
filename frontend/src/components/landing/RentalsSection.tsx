import { serverGet } from "@/lib/server-api";
import type { NearbyShops, StartPoint } from "@/lib/types";
import { SectionHead } from "./Featured";
import { RentalTabs, type Ride } from "./RentalTabs";

export async function RentalsSection({ from }: { from?: StartPoint }) {
  if (!from) return null;
  const data = await serverGet<NearbyShops>(`/rentals/nearby?lat=${from.lat}&lng=${from.lng}&radiusKm=25`, 300);
  const rides: Ride[] = (data?.shops ?? []).flatMap((s) => s.vehicles.map((v) => ({ id: v.id, shopId: s.id, shop: s.name, type: v.type, model: v.model, seats: v.seats, perDay: v.pricePerDay, licence: v.licenceRequired })));
  if (rides.length === 0) return null;
  return (
    <section id="rentals" className="container pt-16 lg:pt-[104px]">
      <SectionHead title={<>Your own <em>set of wheels</em></>} text="From local shops in Bengaluru, our first rental city, by the hour or the day. Bring your licence, or take a car with a driver." href="/rentals" />
      <RentalTabs rides={rides} />
    </section>
  );
}
