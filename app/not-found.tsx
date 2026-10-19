import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Container } from "@/components/common/container";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <Container className="flex flex-col items-center gap-6 py-24 text-center">
          <span className="font-mono text-xs uppercase tracking-widest text-gold">404</span>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">Page not found</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            That page doesn&apos;t exist or has moved. You can analyze a wallet from the start page.
          </p>
          <Link href={ROUTES.dashboard} className={buttonVariants({ variant: "gold" })}>
            Analyze a wallet
          </Link>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
