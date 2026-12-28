import { BookOpen, Calculator, Code2, Atom, Languages, FlaskConical, Globe2, Landmark } from "lucide-react";

export function SubjectIcon({ slug }: { slug: string }) {
  const Icon = slug.startsWith("math") ? Calculator : slug === "russian" ? Languages : slug.includes("informatics") ? Code2 : slug.includes("physics") ? Atom : slug.includes("chemistry") ? FlaskConical : slug.includes("geo") ? Globe2 : slug.includes("history") ? Landmark : BookOpen;
  return <span aria-hidden="true" className={"subject-icon " + (slug === "russian" ? "subject-green" : slug.startsWith("math") ? "subject-blue" : "")}><Icon size={24} strokeWidth={1.8}/></span>;
}
