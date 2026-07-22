<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppButton from '@/components/ui/AppButton.vue'

const auth = useAuthStore()

const learnerSteps = [
  { title: 'Browse modules', body: 'Open the published catalog. Enroll when you start a module.' },
  { title: 'Study the material', body: 'Read PDFs in-browser. Download PowerPoint when needed.' },
  { title: 'Mark complete', body: 'Confirm you finished the material to unlock the quiz.' },
  { title: 'Pass the quiz', body: 'Up to three attempts. Questions shuffle each try. Default pass mark 80%.' },
  { title: 'Review progress', body: 'See scores, attempt history, and per-question feedback.' },
]

const quizTypes = [
  'Single choice',
  'Multi choice',
  'True / False',
  'Short answer',
  'Matching',
  'Ordering',
  'Scenario',
]

const roles = [
  {
    title: 'Employee',
    body: 'Register with work ID and IC. Complete modules, take quizzes, track your dashboard.',
  },
  {
    title: 'Trainer',
    body: 'Create modules, upload PDF/PPT, build questions, publish, use gradebook and CSV reports.',
  },
  {
    title: 'Admin',
    body: 'Seeded account only. Manage roles and reset passwords for your organisation.',
  },
]

/** Industry context — sourced figures; not claims about this product. */
const industryFacts = [
  {
    figure: '93%',
    label: 'of companies use eLearning for training (2026)',
    source: 'eLearning Industry',
    href: 'https://elearningindustry.com/elearning-statistics-and-facts',
  },
  {
    figure: '61%',
    label: 'of L&D leaders prioritise closing skill gaps',
    source: 'eLearning Industry / industry L&D surveys',
    href: 'https://elearningindustry.com/elearning-statistics-and-facts',
  },
  {
    figure: '40–60%',
    label: 'less time often cited for online vs classroom training',
    source: 'iSpring eLearning statistics 2026',
    href: 'https://www.ispring.com/knowledge-hub/elearning-statistics',
  },
]
</script>

<template>
  <div class="bg-nexa-cream text-nexa-navy">
    <!-- Hero: one composition — brand, headline, support, CTAs -->
    <section class="relative overflow-hidden border-b border-nexa-border">
      <div
        class="pointer-events-none absolute inset-0 bg-nexa-surface opacity-60"
        aria-hidden="true"
      />
      <div
        class="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-nexa-teal/10"
        aria-hidden="true"
      />
      <div
        class="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-nexa-sky/15"
        aria-hidden="true"
      />

      <div class="relative mx-auto max-w-6xl px-4 py-16 md:py-24">
        <p
          class="font-nexa-display text-4xl font-semibold tracking-tight text-nexa-navy md:text-6xl"
        >
          Online Training
        </p>
        <h1 class="mt-6 max-w-2xl font-nexa-display text-2xl leading-snug text-nexa-navy md:text-3xl">
          Skills modules your team can finish — then prove with a quiz.
        </h1>
        <p class="mt-4 max-w-xl text-base leading-relaxed text-nexa-secondary md:text-lg">
          Internal corporate training: publish PDF and PowerPoint modules, assess with seven quiz
          types, and track pass rates. Built for employees, trainers, and admins in one organisation.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <template v-if="!auth.isAuthenticated">
            <RouterLink to="/register">
              <AppButton>Create account</AppButton>
            </RouterLink>
            <RouterLink to="/login">
              <AppButton variant="secondary">Log in</AppButton>
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink to="/modules">
              <AppButton>Browse modules</AppButton>
            </RouterLink>
            <RouterLink :to="auth.isTrainer ? '/trainer/analytics' : '/dashboard'">
              <AppButton variant="secondary">
                {{ auth.isTrainer ? 'Analytics' : 'Dashboard' }}
              </AppButton>
            </RouterLink>
          </template>
        </div>
      </div>
    </section>

    <!-- Why now: industry context -->
    <section class="border-b border-nexa-border bg-white">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl text-nexa-navy md:text-3xl">
          Why organisations run skills training online
        </h2>
        <p class="mt-3 max-w-2xl text-nexa-secondary">
          Digital learning is the default for workforce development. Figures below are industry
          research — not metrics from this product.
        </p>
        <div class="mt-10 grid gap-8 sm:grid-cols-3">
          <article v-for="fact in industryFacts" :key="fact.figure">
            <p class="font-nexa-display text-4xl text-nexa-teal">{{ fact.figure }}</p>
            <p class="mt-2 text-sm leading-relaxed text-nexa-navy">{{ fact.label }}</p>
            <a
              :href="fact.href"
              class="mt-2 inline-block text-xs font-medium text-nexa-sky hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              Source: {{ fact.source }}
            </a>
          </article>
        </div>
        <p class="mt-8 max-w-3xl text-sm leading-relaxed text-nexa-secondary">
          Buyers in 2026 look for structured modules, assessments with clear pass rules, role-based
          access, and exportable progress reports — foundations this platform implements for a single
          organisation. Advanced enterprise add-ons (SSO, AI authoring, SCORM) are out of current
          scope.
        </p>
      </div>
    </section>

    <!-- What you get -->
    <section class="border-b border-nexa-border bg-nexa-cream">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl text-nexa-navy md:text-3xl">What Online Training includes</h2>
        <p class="mt-3 max-w-2xl text-nexa-secondary">
          Features that ship today — matched to a skills-focused internal LMS.
        </p>
        <ul class="mt-10 grid gap-6 md:grid-cols-2">
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">Module catalog</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              Open catalog of published modules. Employees enroll by opening a course.
            </p>
          </li>
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">PDF & PowerPoint materials</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              PDF opens inline. PowerPoint downloads for reliable viewing. Material must load before
              “mark complete.”
            </p>
          </li>
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">Quiz engine</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              Seven question types, shuffled order and options, default 80% pass mark, max three
              attempts, results and review pages.
            </p>
          </li>
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">Trainer tools</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              Module settings, materials, question editor, publish gates, gradebook, analytics, CSV
              export.
            </p>
          </li>
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">Admin controls</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              Change roles, reset passwords. Cannot demote the last admin.
            </p>
          </li>
          <li class="border-l-4 border-nexa-teal pl-4">
            <h3 class="font-semibold text-nexa-navy">Account recovery</h3>
            <p class="mt-1 text-sm text-nexa-secondary">
              Profile edit, change password, and forgot-password via work ID + Malaysian IC (12
              digits).
            </p>
          </li>
        </ul>
      </div>
    </section>

    <!-- How it works -->
    <section class="border-b border-nexa-border bg-white">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl text-nexa-navy md:text-3xl">Learner path</h2>
        <p class="mt-3 max-w-2xl text-nexa-secondary">
          Same flow industry LMS buyers expect for skills modules: content → gate → assessment →
          record.
        </p>
        <ol class="mt-10 space-y-6">
          <li
            v-for="(step, i) in learnerSteps"
            :key="step.title"
            class="flex gap-4"
          >
            <span
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-nexa-sm bg-nexa-surface font-nexa-display text-lg text-nexa-teal"
            >
              {{ i + 1 }}
            </span>
            <div>
              <h3 class="font-semibold text-nexa-navy">{{ step.title }}</h3>
              <p class="mt-1 text-sm text-nexa-secondary">{{ step.body }}</p>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- Quiz types -->
    <section class="border-b border-nexa-border bg-nexa-surface">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl text-nexa-navy md:text-3xl">Assessment types</h2>
        <p class="mt-3 max-w-2xl text-nexa-secondary">
          Variety matters for skills checks — not only multiple choice. Trainers can mix all seven.
        </p>
        <ul class="mt-8 flex flex-wrap gap-3">
          <li
            v-for="t in quizTypes"
            :key="t"
            class="rounded-nexa-sm border border-nexa-border bg-white px-4 py-2 text-sm font-medium text-nexa-navy"
          >
            {{ t }}
          </li>
        </ul>
      </div>
    </section>

    <!-- Roles -->
    <section class="border-b border-nexa-border bg-white">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl text-nexa-navy md:text-3xl">Who uses it</h2>
        <p class="mt-3 max-w-2xl text-nexa-secondary">
          Single-organisation setup. Employees and trainers self-register; admin is seeded.
        </p>
        <div class="mt-10 grid gap-8 md:grid-cols-3">
          <article v-for="role in roles" :key="role.title">
            <h3 class="font-nexa-display text-xl text-nexa-teal">{{ role.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-nexa-secondary">{{ role.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="bg-nexa-navy text-white">
      <div class="mx-auto max-w-6xl px-4 py-16">
        <h2 class="font-nexa-display text-2xl md:text-3xl">Start with a module today</h2>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
          Register as an employee to learn, or as a trainer to publish. Keep training records in one
          place for your team.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <template v-if="!auth.isAuthenticated">
            <RouterLink to="/register">
              <AppButton>Register</AppButton>
            </RouterLink>
            <RouterLink to="/login">
              <AppButton variant="secondary">Log in</AppButton>
            </RouterLink>
          </template>
          <RouterLink v-else to="/modules">
            <AppButton>Go to modules</AppButton>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
