import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Catalog from "@/components/Catalog";
import { getCategories } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tienda/[categoria]">): Promise<Metadata> {
  const { categoria } = await params;
  const cat = (await getCategories()).find((c) => c.slug === categoria);
  return cat ? { title: cat.name, description: cat.description } : { title: "Tienda" };
}

export default async function CategoriaPage({ params, searchParams }: PageProps<"/tienda/[categoria]">) {
  const { categoria } = await params;
  const cat = (await getCategories()).find((c) => c.slug === categoria);
  if (!cat) notFound();
  return <Catalog active={cat} searchParams={searchParams} />;
}
