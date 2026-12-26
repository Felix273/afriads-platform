"use client";

/** Shown when a page breaks. What someone added is still saved in their browser. */
export default function ErrorPage() {
  return (
    <main className="broken">
      <h1>Something went wrong on this page.</h1>
      <p>What you added is still saved. Reload the page to try again.</p>
      <button className="button main large" type="button" onClick={() => window.location.reload()}>Reload the page</button>
    </main>
  );
}
