export default function TestToolsLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <div className="h-16 bg-light-surface-container-lowest border-b border-light-outline-variant" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <div className="h-7 w-64 rounded bg-light-surface-container-high animate-pulse" />
          <div className="h-4 w-full max-w-xl rounded bg-light-surface-container-high animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-52 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 animate-pulse"
            />
          ))}
        </div>
        <div className="h-56 bg-light-surface-container-lowest border border-light-outline-variant rounded-md animate-pulse" />
      </main>
    </div>
  );
}
