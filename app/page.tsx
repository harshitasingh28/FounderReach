import Link from "next/link";
import { FileUp, Radar, PenLine, ListChecks, ShieldCheck, Target, Search } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const STEPS = [
  { icon: FileUp, title: "Add your background", text: "Upload your resume. FounderReach reads it in your browser and pulls out your skills, projects and education for you to correct." },
  { icon: Radar, title: "See who fits", text: "Indian startups and their founders are ranked against your profile, with the reasons shown next to every score." },
  { icon: PenLine, title: "Draft the email", text: "Get a short email built only from facts in your profile and the sourced startup record. Edit it freely." },
  { icon: ListChecks, title: "Track what happens", text: "Keep notes, statuses and follow-up dates for every conversation in one place." },
];

const FEATURES = [
  { icon: Target, title: "Explainable matching", text: "Every match score is broken down into skills, projects, interests, location and stage. No black box." },
  { icon: ShieldCheck, title: "Honest by design", text: "No invented founders, no made-up emails, no fake sent status. Unknown stays unknown." },
  { icon: Search, title: "Built for India", text: "A curated list of Indian startups with source links, so you can check every fact yourself." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost"><Link href="/discover">Explore startups</Link></Button>
          <Button asChild><Link href="/onboarding">Get started</Link></Button>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24">
          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Your next opportunity starts with the right conversation.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            FounderReach helps students and early-career engineers find the Indian startup founders
            worth writing to, and drafts an honest, personal email for each one.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/onboarding">Get started</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/discover">Explore startups</Link></Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Free to use. Your resume never leaves your browser.</p>
        </section>

        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
            <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex flex-col gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-5" /></span>
                  <h3 className="font-semibold">{i + 1}. {title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">Why it is different</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <Card key={title}>
                <CardHeader>
                  <Icon className="mb-2 size-5 text-primary" />
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{text}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-6 text-sm text-muted-foreground">
          <span>FounderReach. A student project, not affiliated with Mapped.</span>
          <span>Demo mode: no email is ever sent to a founder.</span>
        </div>
      </footer>
    </div>
  );
}
