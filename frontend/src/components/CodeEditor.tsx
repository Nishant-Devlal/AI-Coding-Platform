"use client";

import { useState } from "react";

interface CodeEditorProps {
  starterCode: string;
  starterCodePython: string;
  starterCodeCpp: string;
  executionMode: string;
  problemId: number;
  contestId?: number;
}

const defaultCode: Record<string, string> = {
  Python: `def solution():
    # Write your solution here
    pass`,

  "C++": `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;

    // Write your solution here

    return 0;
}`,
};

export default function CodeEditor({
  starterCode,
  starterCodePython,
  starterCodeCpp,
  executionMode,
  problemId,
  contestId,
}: CodeEditorProps) {
  const getStarterCode = (lang: string) => {
    if (lang === "Python") {
      return starterCodePython || starterCode || defaultCode.Python;
    }
    if (lang === "C++") {
      return starterCodeCpp || defaultCode["C++"];
    }
    return defaultCode[lang] || "";
  };

  const [language, setLanguage] = useState("Python");
  const [code, setCode] = useState(() => {
    if (executionMode === "function") {
      return starterCodePython || defaultCode.Python;
    }
    return starterCode || defaultCode.Python;
  });

  const [output, setOutput] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<any>(null);

  const handleLanguageChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const newLanguage = event.target.value;

    setLanguage(newLanguage);

    if (executionMode === "function") {
      if (newLanguage === "Python") {
        setCode(starterCodePython || defaultCode.Python);
      } 
      else {
        setCode(starterCodeCpp || defaultCode["C++"]);
      }
    } 
    else {
      setCode(starterCode || defaultCode[newLanguage]);
    }

    setOutput(null);
    setSubmission(null);
  };

  const handleRun = async () => {
    setRunning(true);
    setOutput(null);

    try {
      const token = localStorage.getItem("access_token");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch("http://127.0.0.1:8000/api/run", {
        method: "POST",
        headers,
        body: JSON.stringify({
          problem_id: problemId,
          language,
          code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Code execution failed."
        );
      }

      setOutput(data);
    } 

    catch (error) {
      console.error(error);
      setOutput({
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not connect to execution server.",
      });
    } 
    
    finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmission(null);

    try {
      const token = localStorage.getItem("access_token");

      if (!token) {
        throw new Error("Please log in before submitting your solution.");
      }

      const submitUrl = contestId
        ? `http://127.0.0.1:8000/api/contests/${contestId}/submit`
        : "http://127.0.0.1:8000/api/submit";

      const response = await fetch(
        submitUrl,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            problem_id: problemId,
            language,
            code,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("user");

          throw new Error(
            "Your session has expired. Please log in again."
          );
        }

        throw new Error(
          data.detail || "Submission failed."
        );
      }

      setSubmission(data);
    } 
    
    catch (error) {
      console.error(error);

      setSubmission({
        success: false,
        status:
          error instanceof Error
            ? error.message
            : "Submission Error",
        passed: 0,
        total: 0,
        runtime: 0,
      });
    } 
    
    finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[600px] flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">

        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={handleLanguageChange}
            className="rounded-md bg-slate-800 px-3 py-2 text-sm text-white outline-none"
          >
            <option value="Python">Python</option>
            <option value="C++">C++</option>
          </select>

          {executionMode === "function" && (
            <span className="rounded border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-400">
              Function Mode
            </span>
          )}
        </div>

        <div className="flex gap-2">

          <button
            onClick={handleRun}
            disabled={running}
            className="rounded-md bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? "Running..." : "Run"}
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting || running}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit"}
          </button>

        </div>
      </div>

      <textarea
        value={code}
        onChange={(event) => setCode(event.target.value)}
        spellCheck={false}
        className="min-h-[450px] flex-1 resize-none bg-slate-950 p-5 font-mono text-sm leading-6 text-slate-200 outline-none"
      />

      {output && (
        <div className="border-t border-slate-800 bg-slate-900 p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">
            Test Results
          </h3>

          {output.error ? (
            <div className="rounded-md bg-red-950/40 p-3 text-sm text-red-400">
              {output.error}
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">

                <p className="text-sm text-slate-400">
                  {output.passed} / {output.total} tests passed
                </p>

                {output.success ? (
                  <span className="font-semibold text-green-400">
                    Accepted
                  </span>
                ) : (
                  <span className="font-semibold text-red-400">
                    Failed
                  </span>
                )}

              </div>

              <div className="space-y-2">

                {output.results?.map((result: any) => (
                  <div
                    key={result.test_case}
                    className="rounded-md bg-slate-950 p-3 text-sm"
                  >

                    <div className="font-medium text-slate-200">
                      {result.passed ? "✅" : "❌"} Test Case{" "}
                      {result.test_case}
                    </div>

                    {result.expected_output != null && (
                      <div className="mt-2 text-slate-500">
                        Expected:{" "}
                        <span className="text-slate-300">
                          {result.expected_output}
                        </span>
                      </div>
                    )}

                    {result.actual_output != null && (
                      <div className="text-slate-500">
                        Actual:{" "}
                        <span className="text-slate-300">
                          {result.actual_output}
                        </span>
                      </div>
                    )}

                  </div>
                ))}

              </div>
            </>
          )}
        </div>
      )}

      {submission && (
        <div className="border-t border-slate-800 bg-slate-900 p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">
            Submission Result
          </h3>
          <div className="rounded-lg bg-slate-950 p-4">
            <div className="mb-3 flex items-center justify-between">
              
              <span className="text-sm text-slate-400">
                Status
              </span>

              <span
                className={
                  submission.success
                    ? "font-semibold text-green-400"
                    : "font-semibold text-red-400"
                }
              >
                {submission.success
                  ? "✅ Accepted"
                  : `❌ ${submission.status}`}
              </span>

            </div>

            <div className="mb-2 flex items-center justify-between">

              <span className="text-sm text-slate-400">
                Test Cases
              </span>

              <span className="text-sm text-slate-200">
                {submission.passed} / {submission.total}
              </span>

            </div>

            <div className="flex items-center justify-between">

              <span className="text-sm text-slate-400">
                Runtime
              </span>

              <span className="text-sm text-slate-200">
                {submission.runtime}s
              </span>

            </div>

            {contestId !== undefined && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-sm text-slate-400">
                  Points Earned
                </span>

                <span className="font-semibold text-green-400">
                  {submission.points_awarded ?? 0} points
                </span>
              </div>
            )}

          </div>
        </div>
      )}
      
    </div>
  );
}