"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/common/container";
import { ROUTES } from "@/lib/constants";

/** Last-resort page for an unexpected error while rendering. Shows no technical details to the visitor. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background">
      <Container className="flex flex-col items-center gap-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">Something went wrong</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          An unexpected problem stopped this page from loading. Trying again usually fixes it.
        </p>
        <div className="flex gap-3">
          <Button variant="gold" onClick={reset}>
            Try again
          </Button>
          <Link href={ROUTES.home} className={buttonVariants({ variant: "outline" })}>
            Go to start page
          </Link>
        </div>
      </Container>
    </div>
  );
}
