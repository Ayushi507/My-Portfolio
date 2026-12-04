import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Code2 } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { education, experience, profile, projects, skills } from "@/content/resume";
import { SECTIONS, scrollToSection, type SectionId } from "@/components/studio/sections";

const Studio = lazy(() => import("@/components/studio/Studio"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ayushi Raj — Full-Stack & AI Developer · 3D Studio" },
      { name: "description", content: "Step into Ayushi Raj's cozy 3D studio: full-stack and AI projects, skills and experience." },
      { property: "og:title", content: "Ayushi Raj — 3D Portfolio Studio" },
      { property: "og:description", content: "Explore a cozy 3D studio to discover Ayushi's projects, skills and experience." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const LABELS: Record<SectionId, string> = {
  intro: "Studio", about: "About", projects: "Projects", skills: "Skills", experience: "Experience", contact: "Contact",
};

function useActiveSection() {
  const [active, setActive] = useState<SectionId>("intro");
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id as SectionId)),
      { threshold: 0.5 },
    );
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);
  return active;
}

function Panel({ side, children }: { side: "left" | "right"; children: React.ReactNode }) {
  return (
    <div className={`pointer-events-auto w-full max-w-md rounded-3xl border border-border bg-card/80 p-7 shadow-soft backdrop-blur-md ${side === "right" ? "md:ml-auto" : ""}`}>
      {children}
    </div>
  );
}

function Kicker({ n, children }: { n: string; children: React.ReactNode }) {
  return <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-primary">{n} — {children}</p>;
}

function Index() {
  const active = useActiveSection();
  return (
    <div className="relative bg-background text-foreground">
      <div className="fixed inset-0 z-0">
        <ClientOnly fallback={<div className="h-full w-full bg-background" />}>
          <Suspense fallback={<div className="h-full w-full bg-background" />}>
            <Studio />
          </Suspense>
        </ClientOnly>
        <div className="pointer-events-none absolute inset-0 bg-vignette" />
      </div>

      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-10">
        <button onClick={() => scrollToSection("intro")} className="font-display text-xl italic">Ayushi<span className="text-primary">.</span></button>
        <nav className="hidden gap-6 font-mono text-xs uppercase tracking-widest md:flex">
          {SECTIONS.slice(1).map((s) => (
            <button key={s.id} onClick={() => scrollToSection(s.id)} className={active === s.id ? "text-primary" : "text-muted-foreground transition-colors hover:text-foreground"}>
              {LABELS[s.id]}
            </button>
          ))}
        </nav>
        <a href={`mailto:${profile.email}`} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Let's talk</a>
      </header>

      <aside className="fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        {SECTIONS.map((s) => (
          <button key={s.id} aria-label={`Go to ${LABELS[s.id]}`} onClick={() => scrollToSection(s.id)}
            className={`h-2.5 w-2.5 rounded-full transition-all ${active === s.id ? "scale-125 bg-primary" : "bg-foreground/30"}`} />
        ))}
      </aside>

      <main className="pointer-events-none relative z-10">
        <section id="intro" className="flex min-h-screen flex-col justify-end px-6 pb-16 md:px-10">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">{profile.role}</p>
          <h1 className="mt-3 font-display text-[16vw] leading-[0.85] tracking-tight md:text-[10rem]">
            Ayushi <em className="text-primary">Raj</em>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">
            Welcome to my little studio. Scroll to walk around, or click anything in the room — the window, the desk, the shelf — to open that part of my work.
          </p>
          <p className="mt-8 animate-bounce font-mono text-xs uppercase tracking-widest text-muted-foreground">↓ scroll to explore</p>
        </section>

        <section id="about" className="flex min-h-screen items-center px-6 md:px-10">
          <Panel side="right">
            <Kicker n="01">The window</Kicker>
            <h2 className="font-display text-4xl">Clean UI, fast pages, <em className="text-primary">real security.</em></h2>
            <p className="mt-4 text-muted-foreground">{profile.summary}</p>
            <div className="mt-5 border-t border-border pt-4 text-sm">
              <p className="font-medium">{education.degree}</p>
              <p className="text-muted-foreground">{education.school} · {education.years}</p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">📍 {profile.location}</p>
          </Panel>
        </section>

        <section id="projects" className="min-h-screen px-6 py-28 md:px-10">
          <div className="max-w-md"><Kicker n="02">The desk</Kicker><h2 className="font-display text-4xl md:text-5xl">Things I've <em className="text-primary">shipped</em></h2></div>
          <div className="mt-[38vh] grid gap-5 md:grid-cols-3">
            {projects.map((p) => (
              <article key={p.title} className="pointer-events-auto flex flex-col rounded-3xl border border-border bg-card/85 p-6 shadow-soft backdrop-blur-md transition-transform hover:-translate-y-1">
                <h3 className="font-display text-3xl">{p.title}</h3>
                <p className="text-sm text-primary">{p.tagline}</p>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  {p.points.map((pt) => <li key={pt} className="flex gap-2"><span className="text-accent">✦</span>{pt}</li>)}
                </ul>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.stack.map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[11px] text-secondary-foreground">{s}</span>)}
                </div>
                <div className="mt-auto grid grid-cols-2 gap-2 pt-5 text-sm">
                  <a href={p.live} target="_blank" rel="noreferrer" aria-label={`${p.title} live demo`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 font-medium text-primary-foreground transition-opacity hover:opacity-90">
                    Live Demo <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a href={p.github} target="_blank" rel="noreferrer" aria-label={`${p.title} GitHub repository`} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 font-medium transition-colors hover:bg-secondary">
                    <Code2 className="h-3.5 w-3.5" /> GitHub
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="skills" className="flex min-h-screen items-center px-6 md:px-10">
          <Panel side="right">
            <Kicker n="03">The bookshelf</Kicker>
            <h2 className="font-display text-4xl">My <em className="text-primary">toolkit</em></h2>
            <div className="mt-5 space-y-4">
              {skills.map((g) => (
                <div key={g.group}>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{g.group}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {g.items.map((s) => <span key={s} className="rounded-md border border-border px-2 py-0.5 text-xs">{s}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </section>

        <section id="experience" className="flex min-h-screen items-end px-6 pb-20 md:px-10">
          <div className="w-full">
            <Kicker n="04">The pinboard</Kicker>
            <h2 className="font-display text-4xl md:text-5xl">Real-world <em className="text-primary">simulations</em></h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {experience.map((e) => (
                <article key={e.org} className="pointer-events-auto rounded-2xl border border-border bg-card/85 p-5 backdrop-blur-md">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-primary">{e.date}</p>
                  <h3 className="mt-1 font-display text-2xl">{e.org}</h3>
                  <p className="text-xs text-muted-foreground">{e.title}</p>
                  <p className="mt-3 text-sm">{e.outcome}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="flex min-h-screen items-center px-6 md:px-10">
          <Panel side="left">
            <Kicker n="05">The letters</Kicker>
            <h2 className="font-display text-5xl">Let's build <em className="text-primary">something.</em></h2>
            <p className="mt-4 text-muted-foreground">Open to remote roles, internships and freelance projects.</p>
            <a href={`mailto:${profile.email}`} className="mt-6 block rounded-2xl bg-primary px-5 py-4 text-center font-medium text-primary-foreground">{profile.email}</a>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              {[["GitHub", profile.github], ["LinkedIn", profile.linkedin], ["Website", profile.website]].map(([l, h]) => (
                <a key={l} href={h} target="_blank" rel="noreferrer" className="rounded-xl border border-border py-2.5 transition-colors hover:bg-secondary">{l}</a>
              ))}
            </div>
            <p className="mt-6 font-mono text-[11px] text-muted-foreground">© 2026 Ayushi Raj · made with care in a tiny 3D room</p>
          </Panel>
        </section>
      </main>
    </div>
  );
}
