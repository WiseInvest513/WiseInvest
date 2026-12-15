"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { finishVipCardVisit } from "@/lib/vip/card-tracking";

export function VipCardArrival() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== "/vip/apply") return;
    finishVipCardVisit();
    document.addEventListener("visibilitychange", finishVipCardVisit);
    return () => document.removeEventListener("visibilitychange", finishVipCardVisit);
  }, [pathname]);
  return null;
}
