"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpenText,
  Check,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";

const HERO_CAPABILITIES = [
  {
    title: "AI-Powered",
    description: "Vocabulary Discovery",
    icon: Sparkles,
  },
  {
    title: "Smart Review",
    description: "Spaced Repetition",
    icon: RotateCcw,
  },
  {
    title: "Learn in Context",
    description: "Interactive Reading",
    icon: BookOpenText,
  },
];

const FEATURES = [
  {
    title: "AI Scanner",
    description: "Discover useful vocabulary from English text and images.",
    label: "Text & Image Recognition",
    image: "/landing/ai-scanner.webp",
    imageAlt:
      "Learner scanning an open book with a phone to discover vocabulary",
  },
  {
    title: "Vocabulary",
    description: "Build and manage your personal vocabulary collection.",
    label: "Personal Word Library",
    image: "/landing/vocabulary.webp",
    imageAlt:
      "Learner organizing vocabulary flashcards into a personal word library",
  },
  {
    title: "Smart Review",
    description: "Remember words longer with spaced repetition.",
    label: "Spaced Repetition",
    image: "/landing/smart-review.webp",
    imageAlt: "Learner reviewing flashcards beside a calendar and clock",
  },
  {
    title: "Interactive Reader",
    description: "Read, listen, and explore vocabulary in context.",
    label: "Contextual Learning",
    image: "/landing/interactive-reader.webp",
    imageAlt:
      "Learner reading on a tablet with headphones and a contextual vocabulary definition",
  },
];

const WORKFLOW_STEPS = [
  {
    title: "Discover",
    description: "Find English content in everyday life.",
  },
  {
    title: "Understand",
    description: "Explore vocabulary and its meaning in context.",
  },
  {
    title: "Collect",
    description: "Save useful words to your personal vocabulary.",
  },
  {
    title: "Review",
    description: "Practice with spaced repetition.",
  },
  {
    title: "Retain",
    description: "Strengthen long-term vocabulary retention.",
  },
];

export function LandingPageContent() {
  const router = useRouter();
  const { user, openAuthModal } = useAppState();

  const handleStartLearning = () => {
    if (user) {
      router.push("/dashboard");
      return;
    }

    openAuthModal();
  };
  const prefersReduced = useReducedMotion();

  const fadeUp = (delay = 0) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.45, ease: "easeOut" as const, delay },
        };

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section
        id="home"
        aria-labelledby="hero-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 min-h-[calc(100dvh-72px)] flex flex-col justify-center scroll-mt-[72px]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-10 lg:gap-8 xl:gap-12 items-center">
          <motion.div
            className="min-w-0 xl:col-span-5 flex flex-col items-start gap-6"
            {...(prefersReduced
              ? {}
              : {
                  initial: { opacity: 0, y: 14 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.45, ease: "easeOut" },
                })}
          >
            <h1
              id="hero-heading"
              className="text-display-lg-mobile sm:text-display-lg text-text-primary text-balance"
            >
              Learn today.{" "}
              <span className="text-primary">Remember tomorrow.</span>
            </h1>
            <p className="text-body-lg text-text-secondary text-pretty max-w-xl">
              Turn everyday English into lasting knowledge with AI-powered
              vocabulary discovery, interactive reading, and smart review.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleStartLearning}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
              >
                <span>Start Learning</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 py-3 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span>Explore Features</span>
              </a>
            </div>
            <ul
              aria-label="Learning capabilities"
              className="grid w-full grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border pt-6"
            >
              {HERO_CAPABILITIES.map((capability) => {
                const Icon = capability.icon;
                return (
                  <li
                    key={capability.title}
                    className="min-w-0 flex items-start gap-2 sm:flex-col sm:border-l sm:border-border sm:pl-3 sm:first:border-l-0 sm:first:pl-0"
                  >
                    <Icon
                      className="w-4 h-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-1">
                      <span className="text-label-lg text-text-primary">
                        {capability.title}
                      </span>
                      <span className="text-caption text-text-secondary">
                        {capability.description}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>

          <motion.div
            className="min-w-0 xl:col-span-7 flex items-center justify-center"
            {...(prefersReduced
              ? {}
              : {
                  initial: { opacity: 0, y: 14 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.5, ease: "easeOut", delay: 0.08 },
                })}
          >
            <Image
              src="/landing/hero.webp"
              alt="English learner wearing headphones, with a laptop, an open book, and vocabulary cards"
              width={2304}
              height={1728}
              preload
              sizes="(min-width: 1280px) 681px, (min-width: 1024px) calc(50vw - 48px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
              className="w-full h-auto rounded-banner"
            />
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 min-h-[calc(100dvh-72px)] flex flex-col justify-center gap-8 scroll-mt-[72px]"
      >
        <motion.div
          className="flex flex-col items-center text-center gap-3"
          {...fadeUp(0)}
        >
          <h2
            id="features-heading"
            className="text-headline-lg-mobile sm:text-headline-lg text-text-primary text-balance"
          >
            Everything you need to learn better.
          </h2>
          <p className="max-w-xl text-body-lg text-text-secondary text-pretty">
            Discover, collect, practice, and remember - all in one place.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {FEATURES.map((feature, index) => (
            <motion.article
              key={feature.title}
              className="min-w-0 bg-surface border border-border rounded-card overflow-hidden shadow-sm flex flex-col h-full hover:border-primary motion-safe:hover:-translate-y-1 transition-[translate,border-color] duration-200 motion-reduce:transition-none"
              {...fadeUp(index * 0.05)}
            >
              <Image
                src={feature.image}
                alt={feature.imageAlt}
                width={2304}
                height={1728}
                sizes="(min-width: 1280px) 284px, (min-width: 1024px) calc(25vw - 36px), (min-width: 640px) calc(50vw - 38px), calc(100vw - 34px)"
                className="w-full h-auto aspect-[4/3] rounded-t-card shrink-0"
              />
              <div className="flex flex-1 flex-col gap-3 p-5">
                <h3 className="text-title-lg text-text-primary">
                  {feature.title}
                </h3>
                <p className="text-body-md text-text-secondary text-pretty">
                  {feature.description}
                </p>
                <p className="mt-auto border-t border-border pt-4 text-label-sm text-primary">
                  {feature.label}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 min-h-[calc(100dvh-72px)] flex flex-col justify-center gap-8 scroll-mt-[72px]"
      >
        <motion.div
          className="flex flex-col items-center text-center gap-3"
          {...fadeUp(0)}
        >
          <p className="text-label-lg text-primary tracking-wide">
            YOUR LEARNING JOURNEY
          </p>
          <h2
            id="how-it-works-heading"
            className="text-headline-lg-mobile sm:text-headline-lg text-text-primary text-balance"
          >
            From discovery to lasting knowledge.
          </h2>
          <p className="max-w-xl text-body-lg text-text-secondary text-pretty">
            Five simple steps. One continuous learning cycle.
          </p>
        </motion.div>

        <motion.div {...fadeUp(0)}>
          <Image
            src="/landing/learning-journey.webp"
            alt="Five scenes of an English learner discovering vocabulary, understanding meaning, collecting words, reviewing flashcards, and growing knowledge"
            width={3456}
            height={1152}
            sizes="(min-width: 1280px) 1216px, (min-width: 1024px) calc(100vw - 64px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            className="w-full h-auto rounded-banner"
          />
        </motion.div>

        <ol
          role="list"
          aria-label="Learning journey steps"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6"
        >
          {WORKFLOW_STEPS.map((step, index) => (
            <motion.li
              key={step.title}
              className="relative min-w-0 grid grid-cols-[3rem_minmax(0,1fr)] gap-4 lg:grid-cols-1 lg:justify-items-center lg:content-start lg:text-center"
              {...fadeUp(index * 0.05)}
            >
              {index < WORKFLOW_STEPS.length - 1 && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-6 top-12 -bottom-6 border-l border-border sm:hidden"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[calc(50%+1.5rem)] top-6 hidden w-[calc(100%-1.5rem)] border-t border-border lg:block"
                  />
                </>
              )}
              <span
                aria-hidden="true"
                className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-primary-light text-title-lg text-primary"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-title-lg text-text-primary">
                  {step.title}
                </h3>
                <p className="text-body-md text-text-secondary text-pretty">
                  {step.description}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>

        <motion.div
          className="rounded-card bg-primary-light px-6 py-5 text-center sm:px-8"
          {...fadeUp(0)}
        >
          <h3 className="text-title-lg text-text-primary">
            Small steps. Lasting progress.
          </h3>
          <p className="mt-2 text-body-md text-text-secondary text-pretty">
            Discover new words every day and turn them into long-term knowledge.
          </p>
        </motion.div>
      </section>

      {/* Final CTA Banner */}
      <section
        id="get-started"
        aria-labelledby="get-started-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 scroll-mt-[72px]"
      >
        <article className="bg-primary rounded-banner p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-10">
          <motion.div
            className="min-w-0 flex flex-col items-start gap-4"
            {...fadeUp(0)}
          >
            <p className="text-label-lg text-primary-foreground tracking-wide">
              START YOUR JOURNEY
            </p>
            <h2
              id="get-started-heading"
              className="text-headline-lg-mobile sm:text-headline-lg text-primary-foreground text-balance"
            >
              Your next word is waiting.
            </h2>
            <p className="text-body-md text-primary-foreground text-pretty">
              Start building your English vocabulary, one word at a time.
            </p>
            <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-x-4 gap-y-2 text-label-md text-primary-foreground">
              {[
                "Learn in context",
                "Build your vocabulary",
                "Review smarter",
              ].map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <div className="w-full sm:w-auto pt-2">
              <button
                type="button"
                onClick={handleStartLearning}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-[44px] px-8 py-3 rounded-full bg-primary-foreground text-primary text-label-lg hover:bg-primary-light active:bg-background-hover transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>

          <motion.div className="min-w-0 w-full" {...fadeUp(0)}>
            <Image
              src="/landing/get-started.webp"
              alt="English learner wearing headphones and reading on a stack of books, surrounded by vocabulary cards"
              width={2688}
              height={1512}
              sizes="(min-width: 1280px) 540px, (min-width: 1024px) calc(50vw - 100px), (min-width: 640px) calc(100vw - 128px), calc(100vw - 80px)"
              className="w-full h-auto rounded-card"
            />
          </motion.div>
        </article>
      </section>
    </main>
  );
}
