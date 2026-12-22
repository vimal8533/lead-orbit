export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-md text-center space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">LeadOrbit</h1>
        <p className="text-sm text-neutral-600">
          Automated Lead Distribution &amp; Provider Management Platform
        </p>
        <p className="text-xs text-neutral-500 pt-2">
          Project initialized. Awaiting Google Stitch reference files in{" "}
          <code>design/stitch</code> before implementing the UI screens.
        </p>
      </div>
    </main>
  );
}
