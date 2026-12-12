
export default function Loading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-white"
    >

      <div className="mt-8 h-0.5 w-40 overflow-hidden rounded bg-white">
        <div className="h-full w-1/2 animate-[loadbar_1.2s_ease-in-out_infinite] bg-white" />
      </div>
      <span className="sr-only">Loading…</span>
      <style>{`@keyframes loadbar{0%{transform:translateX(-100%)}100%{transform:translateX(200%)}}`}</style>
    </main>
  );
}
