import { navigation } from "@/content/portfolio";

export function SiteHeader() {
  return (
    <header className="site-header wrap">
      <a href="#top" className="wordmark" aria-label="SM. Saksham Malik, home">
        SM.
      </a>
      <nav aria-label="Main navigation">
        <ul>
          {navigation.map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`}>{item.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <span className="header-note mono">PORTFOLIO / V1.0</span>
    </header>
  );
}
