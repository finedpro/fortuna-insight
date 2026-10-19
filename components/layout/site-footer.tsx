import Link from "next/link";
import { Github, Twitter, Send, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/common/container";
import { FOOTER_NAV_ITEMS, FORTUNA_CHAIN, SITE_CONFIG, SOCIAL_LINKS, type SocialLinkLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SOCIAL_ICONS: Record<SocialLinkLabel, LucideIcon> = {
  GitHub: Github,
  X: Twitter,
  Telegram: Send,
};

export function SiteFooter() {
  const year = new Date().getFullYear();
  const socialLinks = SOCIAL_LINKS.filter((link) => link.href.startsWith("https://"));

  return (
    <footer className="border-t border-border">
      <Container className="flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label={`${SITE_CONFIG.name} home`}
          >
            <span className="diamond" aria-hidden="true" />
            <span className="font-display text-base font-semibold tracking-tight text-foreground">
              {SITE_CONFIG.name}
            </span>
          </Link>
          <p className="font-mono text-xs text-muted-foreground">
            © {year} {SITE_CONFIG.name}. All rights reserved.
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            Built by{" "}
            <a
              href={FORTUNA_CHAIN.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm text-foreground hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              {FORTUNA_CHAIN.name}
            </a>
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {FOOTER_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {socialLinks.length > 0 && (
          <div className="flex items-center gap-2">
            {socialLinks.map(({ label, href }) => {
              const Icon = SOCIAL_ICONS[label];
              return (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        )}
      </Container>
    </footer>
  );
}
