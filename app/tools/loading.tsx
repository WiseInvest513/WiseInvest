export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--sample-canvas)]" role="status">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--sample-blue)] border-r-transparent"></div>
        <p className="mt-4 text-sm text-[var(--sample-muted)]">加载工具页面...</p>
      </div>
    </div>
  );
}

