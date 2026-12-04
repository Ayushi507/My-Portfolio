// Scroll stops shared by the 3D camera and the page sections. Order matters.
export type SectionId = "intro" | "about" | "projects" | "skills" | "experience" | "contact";
export const SECTIONS: { id: SectionId; pos: [number, number, number]; target: [number, number, number] }[] = [
  { id: "intro", pos: [9.5, 6.8, 9.5], target: [-0.6, 1.4, -0.8] },
  { id: "about", pos: [1.6, 3, 3.8], target: [-4.9, 2.8, 2] },
  { id: "projects", pos: [1.7, 3.3, -1.3], target: [0.4, 2.2, -4.2] },
  { id: "skills", pos: [-0.2, 2.4, 0.2], target: [-4.6, 1.9, -1] },
  { id: "experience", pos: [-2.8, 3.1, -1.4], target: [-2.8, 3, -5] },
  { id: "contact", pos: [5.6, 3.4, 0.4], target: [3.4, 1.2, -4] },
];
export function scrollToSection(id: SectionId) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}
