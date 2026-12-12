import type { Metadata } from "next"
import { Instrument_Serif } from "next/font/google"
import { ArrowUpRight } from "lucide-react"

import { ThemeSwitcher } from "@/components/theme-switcher"
import { cn } from "@/lib/utils"

import { AuthCard } from "./auth-card"
import { MemoryDemo } from "./memory-demo"
import { RotatingWord } from "./rotating-word"

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
})

export const metadata: Metadata = {
  title: "JournalBuddy · A journal that remembers",
  description:
    "An AI journaling companion. Write freely, then ask questions and get answers drawn from what you actually wrote.",
}

const Logo = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-7"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" />
    <path d="M8 7h6M8 11h4" />
    <circle cx="17" cy="17" r="3" className="fill-amber-500" stroke="none" />
  </svg>
)

const LoginPage = () => (
  <div
    className={cn(
      instrumentSerif.variable,
      "min-h-screen bg-background text-foreground"
    )}
  >
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-10 px-5 py-8 sm:px-8 lg:px-12">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold">
          <Logo />
          JournalBuddy
        </div>
        <div className="flex items-center gap-3 sm:gap-4">
          <a
            href="https://github.com/FavourAkpasi/journal-buddy-v2"
            className="flex items-center gap-1 text-sm hover:text-amber-700 dark:hover:text-amber-400"
          >
            <span className="sm:hidden">Code</span>
            <span className="hidden sm:inline">View the code</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          <ThemeSwitcher />
        </div>
      </header>

      <main className="grid flex-1 content-start items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:content-center lg:gap-x-16">
        <div className="flex flex-col gap-4 lg:col-start-1">
          <span className="text-[13px] font-medium tracking-wider text-amber-800 uppercase dark:text-amber-400">
            An AI journaling companion
          </span>
          <h1 className="font-serif text-5xl leading-none sm:text-6xl xl:text-7xl">
            {/* The space before <br /> keeps "that remembers" apart for screen readers. */}
            {"A journal that "}
            <br />
            <RotatingWord />
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            Text it like a friend. While it replies, it searches everything
            you&apos;ve written and answers with the moments that fit.
          </p>
        </div>

        <div className="w-full max-w-md justify-self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none lg:self-end">
          <AuthCard />
        </div>

        <div className="lg:col-start-1">
          <MemoryDemo />
        </div>
      </main>

      <footer className="flex flex-wrap justify-between gap-3 text-[13px] text-muted-foreground">
        <span>
          Designed and built by{" "}
          <a
            href="https://www.akpasi.com"
            className="text-foreground underline-offset-4 hover:underline"
          >
            Favour Akpasi
          </a>
        </span>
        <span>Next.js · Supabase · pgvector · Gemini</span>
      </footer>
    </div>
  </div>
)

export default LoginPage
