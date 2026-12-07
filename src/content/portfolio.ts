import type { NavigationItem, SkillCategory } from "../types/portfolio";

export const profile = {
  name: "Saksham Malik",
  role: "Full-Stack Developer",
  direction: "Aspiring AI/ML Engineer",
  location: "Bengaluru, India",
  email: "sakshammalik260@gmail.com",
  github: "https://github.com/sakshammalik260-cse",
  linkedin: "https://www.linkedin.com/in/saksham-cse/",
  philosophy: "Learn relentlessly. Build intentionally. Engineer for impact.",
  introduction:
    "I'm a Computer Science and Data Science undergraduate, full-stack developer and aspiring AI/ML engineer. I'm passionate about building intelligent, scalable software that solves real-world problems.",
} as const;

export const navigation = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
] as const satisfies readonly NavigationItem[];

export const skillCategories = [
  { name: "Languages", skills: ["Python", "Java", "JavaScript"] },
  { name: "Frontend", skills: ["HTML", "CSS", "JavaScript", "React"] },
  { name: "Backend", skills: ["Python", "FastAPI", "JavaScript", "REST APIs"] },
  { name: "Databases", skills: ["PostgreSQL"] },
  {
    name: "AI / ML",
    skills: [
      "Machine learning algorithms",
      "Hugging Face",
      "NumPy",
      "Pandas",
      "Matplotlib",
      "Scikit-learn",
      "OpenCV",
    ],
  },
  {
    name: "Cloud & DevOps",
    skills: ["AWS", "Docker", "Kubernetes", "Linux", "Bash"],
  },
  { name: "Developer tools", skills: ["Git", "GitHub", "VS Code", "Vercel"] },
  {
    name: "Computer science",
    skills: [
      "DSA",
      "Object-oriented programming",
      "HTTP",
      "HTTPS",
      "DNS",
      "Client-server architecture",
    ],
  },
] as const satisfies readonly SkillCategory[];
