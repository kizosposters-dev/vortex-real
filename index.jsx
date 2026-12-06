import { createFileRoute } from "@tanstack/react-router";
import TradingWorkspace from "@/components/trading/trading-workspace";

export const Route = createFileRoute("/_authed/")({
  head: () => ({
    meta: [
      { title: "Vortex — Trading & Wallet" },
      {
        name: "description",
        content:
          "BTCUSD trading desk: live market prices, wallet balances, signals, orders and referral earnings in one account.",
      },
      { property: "og:title", content: "BTCUSD — Trading & Wallet" },
      { property: "og:description", content: "Live markets, wallet balances and trading signals in one account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TradingWorkspace,
});