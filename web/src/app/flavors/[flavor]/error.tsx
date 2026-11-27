'use client';

export default function BrineError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main-content" className="brine-loading" tabIndex={-1}>
      <p>صفحهٔ محصول بارگیری نشد.</p>
      <button type="button" onClick={() => reset()}>تلاش دوباره</button>
    </main>
  );
}
