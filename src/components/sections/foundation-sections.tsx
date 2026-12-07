import { profile, skillCategories } from "@/content/portfolio";
import { ExternalLink } from "@/components/ui/external-link";
import { Section } from "@/components/ui/section";

export function FoundationSections() {
  return (
    <>
      <Section id="about" number="02" label="The intent">
        <p className="statement">
          Learn relentlessly.
          <br />
          Build intentionally.
          <br />
          <span>Engineer for impact.</span>
        </p>
        <p className="body-copy">
          {profile.introduction} Through hands-on development, open-source
          contributions and continuous learning, I strive to turn complex ideas
          into meaningful technological solutions.
        </p>
      </Section>
      <Section id="skills" number="03" label="The toolkit">
        <p className="section-intro">
          A growing toolkit.
          <br />
          <span>A connected way of thinking.</span>
        </p>
        <dl className="skills-list">
          {skillCategories.map((category) => (
            <div key={category.name}>
              <dt>{category.name}</dt>
              <dd>{category.skills.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="work" number="04" label="Selected work">
        <p className="section-intro">Built with intention.</p>
        <p className="body-copy">
          Project case studies are being prepared. Explore the source while the
          stories take shape.
        </p>
        <div className="text-links">
          <ExternalLink href={profile.github}>Explore GitHub</ExternalLink>
        </div>
      </Section>
      <Section id="open-source" number="05" label="Open source">
        <p className="section-intro">Better, together.</p>
        <p className="body-copy">
          A dedicated contribution index will follow verification of public pull
          requests and their current status.
        </p>
      </Section>
      <Section id="experience" number="06" label="Experience">
        <p className="mono muted">NOV 2026 — JUN 2027 · REMOTE</p>
        <h3 className="entry-title">
          Software Development
          <br />
          Engineer Intern
        </h3>
        <p className="entry-company">PygenicArc Technologies India Pvt. Ltd.</p>
        <p className="body-copy">
          Team lead on an IoT-based project, with responsibilities in software
          development, technical coordination and project management.
        </p>
      </Section>
      <Section id="education" number="07" label="Learning, always">
        <p className="mono muted">2026 — 2030</p>
        <h3 className="entry-title">
          Computer science.
          <br />
          Data science. Possibility.
        </h3>
        <p className="entry-company">
          B.Tech Computer Science and Engineering · Data Science
        </p>
        <p className="body-copy">JAIN (Deemed-to-be University), Bengaluru</p>
      </Section>
      <Section id="contact" number="08" label="What's next">
        <p className="contact-title">
          Let’s build
          <br />
          <span>something meaningful.</span>
        </p>
        <a className="email-link" href={`mailto:${profile.email}`}>
          {profile.email} <span aria-hidden="true">↗</span>
        </a>
        <div className="text-links">
          <ExternalLink href={profile.github}>GitHub</ExternalLink>
          <ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink>
        </div>
      </Section>
    </>
  );
}
