import { redirect } from "next/navigation";
import { Footer, Header } from "@/components";
import TestingPanelClient from "@/components/TestingPanelClient";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Testing Panel — LeadOrbit",
  description:
    "Testing and operations panel for LeadOrbit lead generation, payment webhooks, allocation retries, and failed email notification recovery.",
};

export default async function TestToolsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Header activePath="/test-tools" routeLabel="/test-tools" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TestingPanelClient />
      </main>

      <Footer />
    </div>
  );
}
