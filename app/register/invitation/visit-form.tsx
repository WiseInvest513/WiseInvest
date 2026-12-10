"use client";

import { useEffect, useRef } from "react";

export function InvitationVisit({ code, ticket, query }: { code: string; ticket: string; query: string }) {
  const form = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    // A prefetched route, link-unfurl request or hidden prerender isn't a visit.
    const proceed = () => {
      if (submitted.current || document.visibilityState !== "visible" ||
          window.top !== window.self || ("prerendering" in document && document.prerendering)) return;
      form.current?.requestSubmit();
    };
    const frame = requestAnimationFrame(proceed);
    document.addEventListener("visibilitychange", proceed);
    document.addEventListener("prerenderingchange", proceed);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", proceed);
      document.removeEventListener("prerenderingchange", proceed);
    };
  }, []);
  return (
    <form ref={form} action="/register/invitation/confirm" method="post" onSubmit={() => { submitted.current = true; }}>
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="query" value={query} />
      <input type="hidden" name="ticket" value={ticket} />
      <button className="rounded-lg bg-amber-400 px-5 py-2.5 font-semibold text-slate-950" type="submit">
        验证邀请码并继续
      </button>
    </form>
  );
}
