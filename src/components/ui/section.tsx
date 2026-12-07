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
      <div className="section-label mono">
        <span>{number}</span>
        <h2 id={`${id}-heading`}>{label}</h2>
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}
