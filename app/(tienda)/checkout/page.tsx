import type { Metadata } from "next";
import CheckoutView from "@/components/CheckoutView";
import { getCheckoutPaymentMethods, getStoreInfo } from "@/lib/catalog";

export const metadata: Metadata = { title: "Finalizar compra" };

export default async function CheckoutPage() {
  const [methods, store] = await Promise.all([getCheckoutPaymentMethods(), getStoreInfo()]);
  return <CheckoutView methods={methods} store={store} />;
}
