// Status pill for the connection test (idle/testing/ok/fail) with model count
// and failure hints; renders TestInfo produced by lib/connection.ts.
import { CircleCheck, CircleAlert } from "lucide-react";

type TestInfo = {
  status: "idle" | "testing" | "ok" | "fail";
  models: string[];
  hints: string[];
};

function TestStatus(props: { test: TestInfo }) {
  const test = props.test;
  if (test.status === "testing") {
    return <div className="text-sm text-muted">Testing connection...</div>;
  }
  if (test.status === "ok") {
    return (
      <div className="flex items-start gap-2 rounded-lg bg-emerald-100 px-3 py-2 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
        <CircleCheck className="mt-0.5 size-4 shrink-0" />
        <span className="text-sm">Connection OK. Models: {test.models.slice(0, 15).join(", ") || "(none returned)"}</span>
      </div>
    );
  }
  if (test.status === "fail") {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-rose-100 px-3 py-2 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
        <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
          <CircleAlert className="size-4 shrink-0" />
          <span className="text-sm font-medium">Connection failed. Common causes:</span>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {test.hints.map((hint) => {
            return <li key={hint}>{hint}</li>;
          })}
        </ul>
      </div>
    );
  }
  return null;
}

export { TestStatus };
