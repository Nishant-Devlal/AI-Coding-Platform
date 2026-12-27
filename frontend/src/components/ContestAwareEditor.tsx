"use client";

import { useSearchParams } from "next/navigation";
import CodeEditor from "@/components/CodeEditor";

interface Props {
  problemId: number;
  starterCode: string;
  starterCodePython: string;
  starterCodeCpp: string;
  executionMode: string;
}

export default function ContestAwareEditor(props: Props) {
  const searchParams = useSearchParams();
  const contestIdParam = searchParams.get("contestId");
  const contestId = contestIdParam ? Number(contestIdParam) : undefined;

  return (
    <CodeEditor
      {...props}
      contestId={contestId}
    />
  );
}