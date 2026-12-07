import { Hero } from "@/components/sections/hero";
import { FoundationSections } from "@/components/sections/foundation-sections";

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <FoundationSections />
    </main>
  );
}
