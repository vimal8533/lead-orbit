import AdminLoginForm from "@/components/AdminLoginForm";

export const metadata = {
  title: "Admin Login — LeadOrbit",
  description: "Operator sign-in for the LeadOrbit Testing Panel.",
};

export default function AdminLoginPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-light-surface text-light-on-surface">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-10 h-10 rounded-md bg-light-primary-container flex items-center justify-center text-light-on-primary-container">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              hub
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              LeadOrbit Admin Access
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Enter the operator password to unlock{" "}
              <span className="font-mono text-mono-sm text-light-on-surface">
                /test-tools
              </span>
              .
            </p>
          </div>
        </div>

        <AdminLoginForm />
      </div>
    </main>
  );
}
