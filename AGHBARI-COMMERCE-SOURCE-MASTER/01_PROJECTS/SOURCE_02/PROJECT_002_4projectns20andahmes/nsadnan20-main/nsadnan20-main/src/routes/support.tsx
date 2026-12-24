import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { CustomerServicesCenterPage } from "@/components/CustomerServicesCenter";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "خدمة العملاء | الأغبري" }, { name: "robots", content: "noindex" }] }),
  component: () => <ClientOnly fallback={null}><CustomerServicesCenterPage /></ClientOnly>,
});
