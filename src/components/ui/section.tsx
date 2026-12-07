import type { ReactNode } from "react";

export function Section({
  id,
  number,
  label,
  children,
}: {
  id: string;
  number: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="section wrap">
      <div className="section-aside">
        <div className="section-label mono">
          <span>{number}</span>
          <h2 id={`${id}-heading`}>{label}</h2>
        </div>
        <div
          className="morph-slot"
          data-particle-stage={
            {
              about: 1,
              skills: 2,
              work: 3,
              "open-source": 3,
              experience: 4,
              education: 4,
              contact: 5,
            }[id]
          }
          aria-hidden="true"
        />
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}
