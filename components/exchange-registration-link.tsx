"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import { exchangeEventName, exchangeLanding, type ExchangeAction } from "@/lib/exchange-events";

// A7s reads these attributes on document bubble instead of emitting its
// generic outbound event (whose URL can contain the invitation code).
function attachLanding(event: MouseEvent<HTMLAnchorElement>) {
  const { landing, campaign } = exchangeLanding();
  event.currentTarget.dataset.a7sPropLanding = landing;
  event.currentTarget.dataset.a7sPropCampaign = campaign;
}

export function ExchangeRegistrationLink({ tracking, ...props }: ComponentPropsWithoutRef<"a"> & { tracking?: ExchangeAction }) {
  if (!tracking || !props.href?.startsWith("https://")) return <a {...props} />;
  return <a {...props}
    data-a7s-event={exchangeEventName(tracking, "register_click")}
    data-a7s-prop-exchange={tracking.exchange}
    data-a7s-prop-placement={tracking.placement}
    onClickCapture={attachLanding}
    onAuxClickCapture={attachLanding}
  />;
}
