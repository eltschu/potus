import { Link } from "react-router-dom";
import { ArrowLeft, FileText } from "lucide-react";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { ReactNode, useEffect, useState } from "react";

export type LegalSection = { id: string; title: string; body: ReactNode };

interface Props {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
  companionLabel: string;
  companionTo: string;
}

export function LegalLayout({ eyebrow, title, intro, sections, companionLabel, companionTo }: Props) {
  const [active, setActive] = useState(sections[0]?.id);
  const updated = new Date().toLocaleDateString(undefined, {
    year: "numeric", month: "long", day: "numeric",
  });

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [sections]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <header className="relative overflow-hidden bg-gradient-presidential text-primary-foreground">
        <div className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 60%, white 1px, transparent 1px)", backgroundSize: "48px 48px, 72px 72px" }} />
        <div className="max-w-6xl mx-auto px-6 pt-8 pb-14 relative">
          <Link to="/" className="inline-flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground text-sm mb-10 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
          <div className="flex items-start gap-6 flex-wrap">
            <PresidentialSeal className="w-20 h-20 shrink-0 drop-shadow-lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent mb-3">
                <FileText className="w-3.5 h-3.5" />
                <span>{eyebrow}</span>
              </div>
              <h1 className="serif text-4xl md:text-5xl font-bold leading-tight">{title}</h1>
              <p className="mt-3 text-sm text-primary-foreground/60">Effective {updated}</p>
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-flag" />
      </header>

      {/* Body */}
      <div className="max-w-6xl mx-auto px-6 py-14 grid gap-12 lg:grid-cols-[220px_1fr]">
        {/* TOC */}
        <aside className="hidden lg:block">
          <nav className="sticky top-8 border-l border-border pl-4 space-y-1 text-sm">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3 font-semibold">Contents</p>
            {sections.map((s, i) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`block py-1.5 transition-colors border-l-2 -ml-[17px] pl-4 ${
                  active === s.id
                    ? "text-primary font-semibold border-accent"
                    : "text-muted-foreground border-transparent hover:text-foreground"
                }`}
              >
                <span className="text-muted-foreground/60 mr-2 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </a>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <article className="min-w-0">
          <div className="rounded-lg border border-border bg-card shadow-paper p-6 md:p-10">
            <div className="text-base text-muted-foreground leading-relaxed border-l-4 border-accent pl-5 mb-10">
              {intro}
            </div>

            <div className="space-y-12">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-24">
                  <div className="flex items-baseline gap-3 mb-4">
                    <span className="serif text-accent text-2xl font-bold tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h2 className="serif text-2xl md:text-[1.7rem] font-bold text-foreground">{s.title}</h2>
                  </div>
                  <div className="prose prose-sm md:prose-base max-w-none text-foreground/85 leading-relaxed [&_a]:text-primary [&_a]:underline [&_a:hover]:text-accent [&_ul]:list-disc [&_ul]:pl-6 [&_ul>li]:mt-1.5 [&_p]:mt-0 [&_p+p]:mt-3 [&_b]:text-foreground [&_b]:font-semibold">
                    {s.body}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-14 pt-6 border-t border-border flex items-center justify-between flex-wrap gap-3 text-sm">
              <span className="text-muted-foreground">See also our{" "}
                <Link to={companionTo} className="text-primary underline hover:text-accent">{companionLabel}</Link>.
              </span>
              <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">
                Back to top ↑
              </a>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
