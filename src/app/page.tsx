import { Hero } from "@/components/sections/hero";
import { FoundationSections } from "@/components/sections/foundation-sections";

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <div id="particle-layer" className="particle-layer" aria-hidden="true">
        <div id="particle-surface" className="portrait-renderer" />
      </div>
      <Hero />
      <FoundationSections />
    </main>
  );
}
