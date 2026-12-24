import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { CustomerLoyaltyWalletPage } from "@/components/CustomerLoyaltyWalletPage";

export const Route = createFileRoute("/loyalty")({
  head: () => ({
    meta: [
      { title: "محفظة نقاط الولاء | متجر الأغبري" },
      { name: "description", content: "رصيد نقاط الولاء والحركات المعتمدة لحساب التاجر." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={<main className="storefront" dir="rtl" role="status">جار تحميل محفظة النقاط...</main>}>
      <CustomerLoyaltyWalletPage />
    </ClientOnly>
  ),
});
