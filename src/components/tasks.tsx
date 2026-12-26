"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { finishedJobs } from "@/lib/motion";
import { RightIcon } from "./icons";

/** What to do next. A job he has finished since last time shows once with a tick. */
export function Tasks({ tasks }: { tasks: [href: string, text: string][] }) {
  const [done, setDone] = useState<{ key: string; text: string }[]>([]);
  useEffect(() => {
    // An offer that ended by its date is not something he did.
    const jobs = tasks.filter(([href]) => !href.startsWith("/admin/offers/")).map(([key, text]) => ({ key, text }));
    const finished = finishedJobs(jobs);
    if (finished.length) setDone(finished);
  }, [tasks]);
  return (
    <>
      {done.length > 0 && (
        <ul role="status">
          {done.map((d) => (
            <li key={d.key} className="task-done">
              <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4.5 12.5l5 5 10-11" /></svg><span>Done: {d.text}</span>
            </li>
          ))}
        </ul>
      )}
      {tasks.length
        ? <ul className="tasks">{tasks.map(([href, text]) => <li key={text}><Link href={href}>{text}<RightIcon /></Link></li>)}</ul>
        : <p className="muted">Nothing is waiting. The website is up to date.</p>}
    </>
  );
}

/** A page left open on the phone gets new enquiries when he comes back to it. */
export function FreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const back = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [router]);
  return null;
}
