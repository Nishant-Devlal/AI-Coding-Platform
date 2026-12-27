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

interface ContestProgress {
  contest_id: number;
  total_points: number;
  earned_points: number;
  total_problems: number;
  solved_count: number;
  attempted_count: number;
  problems: {
    problem_id: number;
    title: string;
    difficulty: string;
    points: number;
    points_earned: number;
    solved: boolean;
    attempts: number;
    status: string;
  }[];
}

interface LeaderboardEntry {
  user_id: number;
  name: string;
  score: number;
  solved_count: number;
  last_accepted_at: string | null;
  rank: number;
}

interface LeaderboardData {
  contest_id: number;
  total_participants: number;
  leaderboard: LeaderboardEntry[];
}

export default function ContestDetailsPage() {
  const params = useParams();
  const contestId = params.id;
  const [contest, setContest] = useState<Contest | null>(null);
  const [problems, setProblems] = useState<ContestProblem[]>([]);
  const [progress, setProgress] = useState<ContestProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaderboard, setLeaderboard] =
  useState<LeaderboardData | null>(null);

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

          // Fetch logged in user's contest progress
          const token = localStorage.getItem("access_token");

          if (token) {
            const progressResponse = await fetch(
              `${API_URL}/api/contests/${contestId}/my-progress`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            if (progressResponse.ok) {
              const progressData: ContestProgress =
                await progressResponse.json();

              setProgress(progressData);
            }
          }
        } 

        catch (err) {
          console.error(err);
          setError("Unable to load contest details. Please try again.");
        } 

        finally {
          setLoading(false);
        }

        // Fetch contest leaderboard
        const leaderboardResponse = await fetch(`${API_URL}/api/contests/${contestId}/leaderboard`);
        if (leaderboardResponse.ok) {
          const leaderboardData: LeaderboardData = await leaderboardResponse.json();
          setLeaderboard(leaderboardData);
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

        {/* Contest Progress */}
        {progress && (
          <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">

            <h2 className="text-xl font-bold">
              Your Contest Progress
            </h2>

            <div className="mt-6 grid gap-6 sm:grid-cols-3">

              <div>
                <p className="text-sm text-slate-400">
                  Total Score
                </p>

                <p className="mt-2 text-3xl font-bold text-green-400">
                  {progress.earned_points}
                  <span className="text-lg text-slate-500">
                    {" "}/ {progress.total_points}
                  </span>
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">
                  Problems Solved
                </p>

                <p className="mt-2 text-3xl font-bold text-white">
                  {progress.solved_count}
                  <span className="text-lg text-slate-500">
                    {" "}/ {progress.total_problems}
                  </span>
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-400">
                  Problems Attempted
                </p>

                <p className="mt-2 text-3xl font-bold text-white">
                  {progress.attempted_count}
                  <span className="text-lg text-slate-500">
                    {" "}/ {progress.total_problems}
                  </span>
                </p>
              </div>

            </div>

            {/* Progress Bar */}
            <div className="mt-6">

              <div className="mb-2 flex justify-between text-sm">
                <span className="text-slate-400">
                  Overall Progress
                </span>

                <span className="text-green-400">
                  {progress.total_points > 0
                    ? Math.round(
                        (progress.earned_points / progress.total_points) * 100
                      )
                    : 0}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-green-500 transition-all duration-500"
                  style={{
                    width: `${
                      progress.total_points > 0
                        ? (progress.earned_points / progress.total_points) * 100
                        : 0
                    }%`,
                  }}
                />

              </div>

            </div>

          </section>
        )}

        {/* Contest Leaderboard */}
        <section className="mt-12">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">
                🏆 Contest Leaderboard
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                See how participants are performing.
              </p>
            </div>

            <span className="text-sm text-slate-400">
              {leaderboard?.total_participants ?? 0} Participants
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">

            {!leaderboard || leaderboard.leaderboard.length === 0 ? (

              <div className="p-10 text-center text-slate-400">
                No participants have registered for this contest yet.
              </div>

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead className="border-b border-slate-800 bg-slate-800/50 text-sm text-slate-400">
                    <tr>
                      <th className="px-6 py-4">Rank</th>
                      <th className="px-6 py-4">Participant</th>
                      <th className="px-6 py-4 text-center">Solved</th>
                      <th className="px-6 py-4 text-right">Score</th>
                    </tr>
                  </thead>

                  <tbody>

                    {leaderboard.leaderboard.map((entry) => (

                      <tr
                        key={entry.user_id}
                        className="border-b border-slate-800 last:border-0 transition hover:bg-slate-800/40"
                      >

                        <td className="px-6 py-4 font-semibold">

                          {entry.rank === 1 ? (
                            <span className="text-xl">🥇</span>
                          ) : entry.rank === 2 ? (
                            <span className="text-xl">🥈</span>
                          ) : entry.rank === 3 ? (
                            <span className="text-xl">🥉</span>
                          ) : (
                            <span className="text-slate-400">
                              #{entry.rank}
                            </span>
                          )}

                        </td>

                        <td className="px-6 py-4">

                          <span className="font-medium text-white">
                            {entry.name}
                          </span>

                        </td>

                        <td className="px-6 py-4 text-center text-slate-300">
                          {entry.solved_count}
                        </td>

                        <td className="px-6 py-4 text-right font-bold text-green-400">
                          {entry.score} pts
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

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

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">

                    <span className="text-slate-400">
                      {problem.difficulty}
                    </span>

                    <span className="text-blue-400">
                      {problem.points} points
                    </span>

                    {progress?.problems.find(
                      (item) => item.problem_id === problem.id
                    )?.solved && (
                      <span className="rounded-full bg-green-500/10 px-3 py-1 font-medium text-green-400">
                        ✓ Solved
                      </span>
                    )}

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