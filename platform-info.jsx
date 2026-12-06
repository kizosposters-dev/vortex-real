import { Clock, Globe2, LineChart, ShieldCheck } from "lucide-react";

const STATS = [
  { Icon: LineChart, value: "9", label: "Markets tracked" },
  { Icon: Clock, value: "4", label: "Signals per day" },
  { Icon: Globe2, value: "24/7", label: "Account access" },
  { Icon: ShieldCheck, value: "USDT", label: "Account currency" },
];

const FEATURES = [
  {
    title: "Multi-market coverage",
    text: "Crypto pairs and gold sit in one list with price, 24h change and volume, so the whole board can be scanned in seconds.",
  },
  {
    title: "Risk-first workspace",
    text: "Funding and signal balances stay separate, transfers are checked against the available balance, and every order is validated on our server before it fills.",
  },
  {
    title: "Account ledger",
    text: "Deposits, transfers, orders, signal credits and withdrawals are recorded on your account, so every balance change has a matching entry in your history.",
  },
];

export default function PlatformInfo() {
  return (
    <section className="platform-info">
      <div className="section-heading">
        <h2>Platform overview</h2>
      </div>

      <div className="info-stats">
        {STATS.map(({ Icon, value, label }) => (
          <div className="info-stat" key={label}>
            <Icon />
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="info-grid">
        {FEATURES.map((feature) => (
          <div className="info-card" key={feature.title}>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </div>
        ))}
      </div>

      <div className="info-about">
        <h3>About this desk</h3>
        <p>
          Vortex is a digital-asset trading desk: a wallet overview, a live market list, order
          tickets, daily signal credits, a bonus wheel and a three-level referral network. Your
          account is protected by a password or a connected sign-in provider, and every balance is
          held in USDT on the desk ledger.
        </p>
      </div>
    </section>
  );
}