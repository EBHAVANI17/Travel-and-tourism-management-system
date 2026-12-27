import { PageHeader } from "@/components/PageHeader";
import { ShopEditor } from "@/components/rentals/ShopEditor";

export const metadata = { title: "Edit shop" };

export default function EditShopPage({ params }: { params: { id: string } }) {
  return (
    <>
      <PageHeader eyebrow="Rental console" title={<>Edit <span className="text-moss">shop</span></>} />
      <section className="container mt-8 max-w-3xl"><ShopEditor id={params.id} /></section>
    </>
  );
}
