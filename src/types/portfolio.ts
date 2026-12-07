export type SectionId = "about" | "skills" | "work" | "experience" | "contact";

export interface NavigationItem {
  readonly id: SectionId;
  readonly label: string;
}

export interface SkillCategory {
  readonly name: string;
  readonly skills: readonly string[];
}

// Future project records must carry evidence before being published.
export interface ProjectEvidence {
  readonly sourceUrl: string;
  readonly checkedAt: string;
  readonly ownership:
    "original" | "collaborative" | "contribution" | "unverified";
}
