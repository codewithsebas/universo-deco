import type { Metadata } from "next";
import Catalog from "@/components/Catalog";

export const metadata: Metadata = { title: "Tienda" };

export default function TiendaPage({ searchParams }: PageProps<"/tienda">) {
  return <Catalog searchParams={searchParams} />;
}
