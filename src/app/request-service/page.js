import { Footer, Header } from "@/components";
import CustomerEnquiryForm from "@/components/CustomerEnquiryForm";

export const metadata = {
  title: "Customer Enquiry — LeadOrbit",
  description:
    "Submit a service enquiry to LeadOrbit for automated routing to an active provider.",
};

export default function RequestServicePage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Header activePath="/request-service" routeLabel="/request-service" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Request a Service
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Submit your requirement below. Each successfully allocated enquiry is distributed to
            three eligible providers, subject to availability and allocation rules.
          </p>
        </div>

        <CustomerEnquiryForm />
      </main>

      <Footer />
    </div>
  );
}
