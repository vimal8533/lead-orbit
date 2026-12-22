import { Footer, Header } from "@/components";
import ProviderDashboardClient from "@/components/ProviderDashboardClient";

export const metadata = {
  title: "Provider Dashboard — LeadOrbit",
  description:
    "Monitor unique customer enquiries, provider assignments, monthly quotas, and subscription status across all 8 LeadOrbit providers.",
};

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Header activePath="/dashboard" routeLabel="/dashboard" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProviderDashboardClient />
      </main>

      <Footer />
    </div>
  );
}
