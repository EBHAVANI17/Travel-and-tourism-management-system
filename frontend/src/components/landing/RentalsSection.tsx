import { serverGet } from "@/lib/server-api";
import type { ShopCard } from "@/lib/types";
import { SectionHead } from "./Featured";
import { RentalTabs, type Ride } from "./RentalTabs";

export async function RentalsSection() {
  const shops = (await serverGet<ShopCard[]>("/rentals/featured", 300)) ?? [];
  const rides: Ride[] = shops.flatMap((s) => s.vehicles.map((v) => ({ id: v.id, shopId: s.id, shop: `${s.name}, ${s.city}`, type: v.type, model: v.model, seats: v.seats, perDay: v.pricePerDay, licence: v.licenceRequired })));
  if (rides.length === 0) return null;
  return (
    <section id="rentals" className="container pt-16 lg:pt-[104px]">
      <SectionHead title={<>Your own <em>set of wheels</em></>} text="From local shops in cities around the world, by the hour or the day. Bring your licence, or take a car with a driver." href="/rentals" />
      <RentalTabs rides={rides} />
    </section>
  );
}
