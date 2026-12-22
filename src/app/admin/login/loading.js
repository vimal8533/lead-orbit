export default function AdminLoginLoading() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-light-surface">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-light-surface-container-high animate-pulse" />
          <div className="h-7 w-48 rounded bg-light-surface-container-high animate-pulse" />
        </div>
        <div className="h-60 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 animate-pulse" />
      </div>
    </main>
  );
}
