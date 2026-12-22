export default function RequestServiceLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <div className="h-16 bg-light-surface-container-lowest border-b border-light-outline-variant" />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-48 rounded bg-light-surface-container-high animate-pulse" />
          <div className="h-4 w-full max-w-lg rounded bg-light-surface-container-high animate-pulse" />
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex flex-col gap-1.5">
                <div className="h-4 w-28 rounded bg-light-surface-container-high animate-pulse" />
                <div className="h-10 w-full rounded bg-light-surface-container-high animate-pulse" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-4 w-40 rounded bg-light-surface-container-high animate-pulse" />
            <div className="h-24 w-full rounded bg-light-surface-container-high animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  );
}
