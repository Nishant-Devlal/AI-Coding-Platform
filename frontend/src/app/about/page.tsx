import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navbar */}
      <nav className="grid grid-cols-3 items-center border-b border-slate-800 px-8 py-5">

        {/* Logo */}
        <Link href="/" className="text-2xl font-bold">
            Code<span className="text-blue-500">AI</span>
        </Link>

        {/* Navigation Links */}
        <div className="flex justify-center gap-8 text-slate-300">
            <Link href="/problems" className="hover:text-white">
            Problems
            </Link>

            <Link href="/contests" className="hover:text-white">
            Contests
            </Link>

            <Link href="/about" className="text-blue-400">
            About
            </Link>
        </div>

        {/* Empty third column */}
        <div></div>

      </nav>

      {/* Hero */}
      <section className="px-6 py-20 text-center">
        <div className="mx-auto max-w-4xl">

          <div className="mb-5 inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
            About CodeAI
          </div>

          <h1 className="text-4xl font-bold md:text-6xl">
            Empowering Developers Through{" "}
            <span className="text-blue-500">Practice and AI</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-400">
            CodeAI is a coding practice platform designed to help developers
            strengthen their problem-solving skills through programming
            challenges, code execution, and performance tracking.
          </p>

        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-2">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <div className="mb-5 text-4xl">🎯</div>

          <h2 className="text-2xl font-bold">
            Our Mission
          </h2>

          <p className="mt-4 leading-8 text-slate-400">
            To make coding practice more accessible and structured by
            providing an environment where developers can solve problems,
            test their solutions, and track their progress.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <div className="mb-5 text-4xl">💡</div>

          <h2 className="text-2xl font-bold">
            Our Vision
          </h2>

          <p className="mt-4 leading-8 text-slate-400">
            To build a learning platform that combines coding challenges,
            intelligent assistance, and progress analytics to help
            developers become confident problem solvers.
          </p>
        </div>

      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-16">

        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold">
            What CodeAI Offers
          </h2>

          <p className="mt-3 text-slate-400">
            Tools designed to improve your coding journey.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">

          <FeatureCard
            icon="💻"
            title="Coding Challenges"
            description="Practice programming problems across different data structures and algorithms."
          />

          <FeatureCard
            icon="⚡"
            title="Code Execution"
            description="Write, run, and submit solutions in Python and C++ with automated test cases."
          />

          <FeatureCard
            icon="📊"
            title="Progress Tracking"
            description="Monitor submissions, solved problems, difficulty levels, and coding activity."
          />

          <FeatureCard
            icon="🏆"
            title="Contests"
            description="Compete in timed coding challenges and compare your performance with others."
          />

          <FeatureCard
            icon="🤖"
            title="AI Assistance"
            description="Explore intelligent hints, explanations, and debugging assistance as the platform evolves."
          />

          <FeatureCard
            icon="📈"
            title="Performance Analytics"
            description="Understand your problem-solving progress through statistics and activity tracking."
          />

        </div>
      </section>

      {/* Technology Stack */}
      <section className="border-y border-slate-800 bg-slate-900/50 px-6 py-16">

        <div className="mx-auto max-w-5xl text-center">

          <h2 className="text-3xl font-bold">
            Built With
          </h2>

          <p className="mt-3 text-slate-400">
            Technologies powering the CodeAI platform.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">

            {[
              "Next.js",
              "React",
              "TypeScript",
              "Tailwind CSS",
              "Python",
              "FastAPI",
              "PostgreSQL",
              "SQLAlchemy",
              "Docker",
            ].map((technology) => (
              <span
                key={technology}
                className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-3 font-medium text-slate-300 transition hover:border-blue-500 hover:text-blue-400"
              >
                {technology}
              </span>
            ))}

          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">

        <h2 className="text-3xl font-bold md:text-4xl">
          Start Your Coding Journey
        </h2>

        <p className="mt-4 text-slate-400">
          Practice consistently, solve problems, and improve every day.
        </p>

        <Link
          href="/problems"
          className="mt-8 inline-block rounded-lg bg-blue-600 px-7 py-3 font-semibold transition hover:bg-blue-700"
        >
          Explore Problems →
        </Link>

      </section>

    </main>
  );
}


function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:-translate-y-1 hover:border-blue-500/50">

      <div className="mb-4 text-3xl">
        {icon}
      </div>

      <h3 className="text-xl font-semibold">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-slate-400">
        {description}
      </p>

    </div>
  );
}