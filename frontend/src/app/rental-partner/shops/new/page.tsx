import { PageHeader } from "@/components/PageHeader";
import { ShopEditor } from "@/components/rentals/ShopEditor";

export const metadata = { title: "Add a rental shop" };

export default function NewShopPage() {
  return (
    <>
      <PageHeader eyebrow="Rental console" title={<>Add a <span className="text-moss">shop</span></>} text="Travellers nearby will see your shop, vehicles and prices. Travvy verifies new shops." />
      <section className="container mt-8 max-w-3xl"><ShopEditor /></section>
    </>
  );
}
