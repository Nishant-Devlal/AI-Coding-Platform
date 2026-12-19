"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Contest {
  id: number;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  created_at: string;
}

type ContestStatus = "Upcoming" | "Ongoing" | "Past";

export default function ContestsPage() {
  const router = useRouter();

  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registeredIds, setRegisteredIds] = useState<number[]>([]);
  const [registeringId, setRegisteringId] = useState<number | null>(null);

  // Fetch contests
  useEffect(() => {
    const fetchContests = async () => {
      try {
        const response = await fetch(`${API_URL}/api/contests/`);
        if (!response.ok) {
          throw new Error("Unable to fetch contests.");
        }
        const data: Contest[] = await response.json();
        setContests(data);
      } 

      catch (err) {
        console.error(err);
        setError("Unable to load contests. Please try again later.");
      } 

      finally {
        setLoading(false);
      }
    };

    fetchContests();
  }, []);

  useEffect(() => {
    const fetchRegistrations = async () => {
        const token = localStorage.getItem("access_token");

        if (!token) return;

        try {
        const response = await fetch(
            `${API_URL}/api/contests/my-registrations`,
            {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            }
        );

        if (!response.ok) {
            throw new Error("Unable to fetch registrations");
        }

        const data = await response.json();

        setRegisteredIds(data.registered_contest_ids);
        } 
        
        catch (error) {
        console.error("Registration fetch error:", error);
        }
    };

    fetchRegistrations();
  }, []);

  // Determine contest status
  const getContestStatus = (contest: Contest): ContestStatus => {
    const now = Date.now();
    const start = new Date(contest.start_time).getTime();
    const end = new Date(contest.end_time).getTime();
    if (now < start) return "Upcoming";
    if (now >= start && now < end) return "Ongoing";
    return "Past";
  };

  // Register for a contest
  const handleRegister = async (contestId: number) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setRegisteringId(contestId);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/contests/${contestId}/register`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Registration failed.");
      }
      setRegisteredIds((previous) => [...previous, contestId]);
    } 
    
    catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } 

    finally {
      setRegisteringId(null);
    }
  };

  // Format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // Format duration
  const getDuration = (start: string, end: string) => {
    const milliseconds = new Date(end).getTime() - new Date(start).getTime();
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const upcomingContests = contests.filter((contest) => getContestStatus(contest) === "Upcoming");
  const ongoingContests = contests.filter((contest) => getContestStatus(contest) === "Ongoing");
  const pastContests = contests.filter((contest) => getContestStatus(contest) === "Past");

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navbar */}
      <nav className="grid grid-cols-3 items-center border-b border-slate-800 px-8 py-5">

        <Link href="/" className="text-2xl font-bold">
          Code<span className="text-blue-500">AI</span>
        </Link>

        <div className="flex justify-center gap-8 text-slate-300">
          <Link href="/problems" className="transition hover:text-white">
            Problems
          </Link>

          <Link href="/contests" className="text-blue-400">
            Contests
          </Link>

          <Link href="/about" className="transition hover:text-white">
            About
          </Link>
        </div>

        <div/>
      </nav>

      {/* Page Header */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="text-center">
          <h1 className="text-4xl font-bold">
            Coding Contests
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-slate-400">
            Challenge yourself, compete with others, and improve your
            problem-solving skills.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-8 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="py-24 text-center text-slate-400">
            Loading contests...
          </div>
        ) : contests.length === 0 ? (
          <div className="mt-12 rounded-xl border border-slate-800 bg-slate-900 p-12 text-center">
            <div className="text-4xl">🏆</div>

            <h2 className="mt-4 text-xl font-semibold">
              No contests available
            </h2>

            <p className="mt-2 text-slate-400">
              Check back later for upcoming coding competitions.
            </p>
          </div>
        ) : (
          <div className="mt-12 space-y-14">

            {/* Upcoming Contests */}
            <ContestSection
              title="Upcoming Contests"
              subtitle="Register now and get ready to compete."
              contests={upcomingContests}
              status="Upcoming"
              formatDate={formatDate}
              getDuration={getDuration}
              registeredIds={registeredIds}
              registeringId={registeringId}
              onRegister={handleRegister}
            />

            {/* Ongoing Contests */}
            <ContestSection
              title="Ongoing Contests"
              subtitle="These competitions are currently live."
              contests={ongoingContests}
              status="Ongoing"
              formatDate={formatDate}
              getDuration={getDuration}
              registeredIds={registeredIds}
              registeringId={registeringId}
              onRegister={handleRegister}
            />

            {/* Past Contests */}
            <ContestSection
              title="Past Contests"
              subtitle="Explore previously conducted competitions."
              contests={pastContests}
              status="Past"
              formatDate={formatDate}
              getDuration={getDuration}
              registeredIds={registeredIds}
              registeringId={registeringId}
              onRegister={handleRegister}
            />

          </div>
        )}
      </section>

    </main>
  );
}

// Contest Section Component
function ContestSection({
  title,
  subtitle,
  contests,
  status,
  formatDate,
  getDuration,
  registeredIds,
  registeringId,
  onRegister,
}: {

  title: string;
  subtitle: string;
  contests: Contest[];
  status: ContestStatus;
  formatDate: (date: string) => string;
  getDuration: (start: string, end: string) => string;
  registeredIds: number[];
  registeringId: number | null;
  onRegister: (id: number) => void;
}) {

  return (
    <section>

      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold">
          {title}
        </h2>
        <p className="mt-2 text-slate-400">
          {subtitle}
        </p>
      </div>

      {contests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-slate-500">
          No {status.toLowerCase()} contests at the moment.
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-6">

          {contests.map((contest) => {
            const isRegistered = registeredIds.includes(contest.id);
            const isRegistering = registeringId === contest.id;

            return (
              <div
                key={contest.id}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:-translate-y-1 hover:border-blue-500/50 md:w-[calc(50%-0.75rem)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/contests/${contest.id}`}
                      className="text-xl font-semibold transition hover:text-blue-400"
                    >
                      {contest.title}
                    </Link>

                    <p className="mt-3 leading-7 text-slate-400">
                      {contest.description || "No description available."}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${
                      status === "Upcoming"
                        ? "bg-blue-500/10 text-blue-400"
                        : status === "Ongoing"
                        ? "bg-green-500/10 text-green-400"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {status}
                  </span>

                </div>

                <div className="mt-6 space-y-3 border-t border-slate-800 pt-5 text-sm text-slate-400">

                  <div className="flex justify-between gap-4">
                    <span>📅 Start</span>
                    <span className="text-right text-slate-200">
                      {formatDate(contest.start_time)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span>🏁 End</span>
                    <span className="text-right text-slate-200">
                      {formatDate(contest.end_time)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>⏱ Duration</span>
                    <span className="text-slate-200">
                      {getDuration(contest.start_time, contest.end_time)}
                    </span>
                  </div>

                </div>

                <div className="mt-6">

                  {status === "Upcoming" ? (
                    <button
                      onClick={() => onRegister(contest.id)}
                      disabled={isRegistered || isRegistering}
                      className={`w-full rounded-lg px-5 py-3 font-semibold transition ${
                        isRegistered
                          ? "cursor-not-allowed bg-green-500/10 text-green-400"
                          : "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                      }`}
                    >
                      {isRegistered
                        ? "✓ Registered"
                        : isRegistering
                        ? "Registering..."
                        : "Register Now"}
                    </button>
                  ) : status === "Ongoing" ? (
                    <button
                      disabled
                      className="w-full cursor-not-allowed rounded-lg bg-green-500/10 px-5 py-3 font-semibold text-green-400"
                    >
                      Contest Live
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full cursor-not-allowed rounded-lg bg-slate-800 px-5 py-3 font-semibold text-slate-400"
                    >
                      Contest Ended
                    </button>
                  )}

                </div>

              </div>
            );
          })}

        </div>
      )}

    </section>
  );
}