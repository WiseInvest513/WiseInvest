"use client";

import { useEffect, useState } from "react";
import { readNavSession, subscribeNavSession, type NavSession } from "@/lib/auth/nav-session-client";
import { vipCardActions, type VipCardStatus } from "./card";

// Reuse the navbar request. Its initial empty snapshot is not proof of a guest.
export function useVipCardStatus() {
  const [status, setStatus] = useState<VipCardStatus | null>(null);
  useEffect(() => {
    let disposed = false;
    let controller: AbortController | undefined;
    let unsubscribe: (() => void) | undefined;
    function refresh(session: NavSession) {
      controller?.abort();
      if (!session) {
        setStatus("NEW");
        return;
      }
      controller = new AbortController();
      const { signal } = controller;
      fetch("/api/account/vip-card", { cache: "no-store", signal })
        .then(async response => response.ok ? response.json() : null)
        .then(data => {
          if (!signal.aborted) setStatus(data && Object.hasOwn(vipCardActions, data.status) ? data.status : "NEW");
        })
        .catch(() => { if (!signal.aborted) setStatus("NEW"); });
    }
    // Subscribing publishes the latest cached session synchronously.
    void readNavSession().catch(() => null).then(() => {
      if (!disposed) unsubscribe = subscribeNavSession(refresh);
    });
    return () => { disposed = true; controller?.abort(); unsubscribe?.(); };
  }, []);
  return status;
}
