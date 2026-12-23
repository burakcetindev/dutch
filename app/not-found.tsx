import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="empty-panel">
      <span className="eyebrow">A SMALL DETOUR</span>
      <h1>That page isn’t here.</h1>
      <p>Let’s get back to your words.</p>
      <Link className="button primary" href="/">
        Back to overview
      </Link>
    </section>
  );
}
