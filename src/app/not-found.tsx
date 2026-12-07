import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="wrap error-page">
      <p className="eyebrow mono">404 / A DIFFERENT PATH</p>
      <h1>
        Nothing here.
        <br />
        Plenty ahead.
      </h1>
      <Link className="button" href="/">
        Return home ↗
      </Link>
    </main>
  );
}
