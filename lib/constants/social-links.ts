/**
 * Public links shown in the site footer. A link with an empty `href` is
 * NOT shown (no dead icons), so to publish one just paste its full
 * https:// address here - nothing else needs to change.
 */
export type SocialLinkLabel = "GitHub" | "X" | "Telegram";

export interface SocialLink {
  label: SocialLinkLabel;
  href: string;
}

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { label: "GitHub", href: "" },
  { label: "X", href: "" },
  { label: "Telegram", href: "" },
];

/** Fortuna Chain, the project behind Fortuna Insight. Shown as a plain "built by" link. */
export const FORTUNA_CHAIN = { name: "Fortuna Chain", href: "https://fortunachain.xyz" } as const;
