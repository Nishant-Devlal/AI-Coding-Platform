"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Contest {
  id: number;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
}

interface ContestProblem {
  id: number;
  title: string;
  description: string;
  difficulty: string;
  topics: string | null;
  points: number;
}

export default function ContestDetailsPage() {
  const params = useParams();
  const contestId = params.id;
  const [contest, setContest] = useState<Contest | null>(null);
  const [problems, setProblems] = useState<ContestProblem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchContestData = async () => {
        try {
          // First fetch contest details
          const contestResponse = await fetch(`${API_URL}/api/contests/${contestId}`);

          if (!contestResponse.ok) {
              throw new Error("Unable to load contest details.");
          }

          const contestData = await contestResponse.json();
          setContest(contestData);
          const now = Date.now();
          const start = new Date(contestData.start_time).getTime();

          // Do not fetch problems before the contest starts
          if (now < start) {
              setProblems([]);
              return;
          }

          // Fetch problems only after the contest starts
          const problemsResponse = await fetch(`${API_URL}/api/contests/${contestId}/problems`);

          if (!problemsResponse.ok) {
              throw new Error("Unable to load contest problems.");
          }

          const problemsData = await problemsResponse.json();
          setProblems(problemsData);
        } 

        catch (err) {
          console.error(err);
          setError("Unable to load contest details. Please try again.");
        } 

        finally {
          setLoading(false);
        }
    };

    fetchContestData();
  }, [contestId]);

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-center text-slate-400">
        Loading contest...
      </main>
    );
  }

  if (error || !contest) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-center text-red-400">
        {error || "Contest not found"}
        <div className="mt-5">
          <Link href="/contests" className="text-blue-400 hover:underline">
            Back to Contests
          </Link>
        </div>
      </main>
    );
  }

  const now = Date.now();
  const start = new Date(contest.start_time).getTime();
  const end = new Date(contest.end_time).getTime();
  const status = now < start ? "Upcoming" : now < end ? "Ongoing" : "Past";

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navbar */}
      <nav className="grid grid-cols-3 items-center border-b border-slate-800 px-8 py-5">
        <Link href="/" className="text-2xl font-bold">
          Code<span className="text-blue-500">AI</span>
        </Link>

        <div className="flex justify-center gap-8 text-slate-300">
          <Link href="/problems" className="hover:text-white">
            Problems
          </Link>
          <Link href="/contests" className="text-blue-400">
            Contests
          </Link>
          <Link href="/about" className="hover:text-white">
            About
          </Link>
        </div>

        <div/>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-12">

        <Link
          href="/contests"
          className="text-sm text-blue-400 hover:underline"
        >
          ← Back to Contests
        </Link>

        {/* Contest Information */}
        <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-bold">
              {contest.title}
            </h1>

            <span className="rounded-full bg-blue-500/10 px-4 py-2 text-blue-400">
              {status}
            </span>
          </div>

          <p className="mt-5 leading-7 text-slate-400">
            {contest.description || "No description available."}
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">Start Time</p>
              <p className="mt-2 font-medium">
                {formatDate(contest.start_time)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">End Time</p>
              <p className="mt-2 font-medium">
                {formatDate(contest.end_time)}
              </p>
            </div>
          </div>

        </section>

        {/* Problems */}
        <section className="mt-12">

          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              Contest Problems
            </h2>

            <span className="text-sm text-slate-400">
              {problems.length} Problems
            </span>
          </div>

          {status === "Upcoming" ? (
            <div className="rounded-xl border border-slate-800 p-10 text-center text-slate-400">
                <p className="text-lg font-semibold text-white">
                Contest has not started yet.
                </p>

                <p className="mt-2">
                Problems will become available when the contest begins.
                </p>
            </div>
            ) : problems.length === 0 ? (
            <div className="rounded-xl border border-slate-800 p-10 text-center text-slate-400">
                No problems have been assigned to this contest yet.
            </div>
            ) : (
            <div className="space-y-4">

              {problems.map((problem, index) => (
                <div
                  key={problem.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-blue-500/50 sm:flex-row sm:items-center"
                >

                  <div>
                    <p className="text-sm text-slate-500">
                      Problem {index + 1}
                    </p>

                    <h3 className="mt-1 text-lg font-semibold">
                      {problem.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap gap-3 text-sm">
                      <span className="text-slate-400">
                        {problem.difficulty}
                      </span>

                      <span className="text-blue-400">
                        {problem.points} points
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/problems/${problem.id}?contestId=${contest.id}`}
                    className="rounded-lg bg-blue-600 px-5 py-3 text-center font-medium transition hover:bg-blue-700"
                  >
                    View Problem →
                  </Link>

                </div>
              ))}

            </div>
          )}

        </section>

      </div>
    </main>
  );
}