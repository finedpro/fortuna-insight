import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Container } from "@/components/common/container";

export interface InfoPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}

/** Shell for plain-reading pages (How it works, Privacy): site header and footer around a narrow text column. */
export function InfoPage({ eyebrow, title, intro, children }: InfoPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <Container className="py-12 md:py-16">
          <article className="mx-auto flex max-w-2xl flex-col gap-10">
            <header className="flex flex-col gap-3">
              <span className="font-mono text-xs uppercase tracking-widest text-gold">{eyebrow}</span>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{title}</h1>
              <p className="text-base text-muted-foreground">{intro}</p>
            </header>
            {children}
          </article>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function InfoList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
