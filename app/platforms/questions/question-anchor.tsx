"use client";

import { useEffect } from "react";

// A fragment isn't sent to the server. Keep the native disclosures usable
// without hydration and reveal the requested one when a shared link is opened.
export function QuestionAnchor() {
  useEffect(() => {
    function reveal() {
      const target = document.getElementById(window.location.hash.slice(1));
      if (!(target instanceof HTMLDetailsElement) || !target.closest("#platform-questions")) return;
      target.open = true;
      target.scrollIntoView({ block: "start" });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return null;
}
