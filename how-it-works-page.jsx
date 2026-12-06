import { Coins, Target, TrendingUp, Calendar, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { coinArt } from "./assets";

const METRICS = [
  { Icon: Coins, label: "Minimum deposit", value: "$50", note: "TRC-20 or BEP-20" },
  { Icon: Target, label: "Per signal", value: "1.5%", note: "of your signal balance" },
  { Icon: TrendingUp, label: "Signal times", value: "4×", note: "13:00–21:00 UTC" },
  { Icon: Calendar, label: "Payouts", value: "On request", note: "Reviewed by our desk" },
];

const STEPS = [
  {
    title: "Fund your wallet",
    text: "Deposit USDT on TRC-20 or BEP-20 from the Wallet tab. Funding and signal account balances are tracked separately.",
  },
  {
    title: "Allocate your signal balance",
    text: "Transfer funds between your funding wallet and signal account. The available balance is checked before each transfer.",
  },
  {
    title: "Register a signal",
    text: "Signals are posted automatically at 13:00, 16:00, 19:00 and 21:00. Tap Receive to add 1.5% of your signal balance.",
  },
];

export default function HowItWorksPage({ demo }) {
  return (
    <div className="standard-content strategy-content">
      <section className="strategy-banner">
        <Image src={coinArt} className="coin-artwork" alt="Gold Bitcoin coins" />
        <div>
          <span className="section-eyebrow">VORTEX SIGNALS</span>
          <h1>
            A disciplined
            <br />
            <span>approach to trading.</span>
          </h1>
          <p>Discipline · Mathematics · Risk management</p>
        </div>
      </section>

      <div className="strategy-metrics">
        {METRICS.map(({ Icon, label, value, note }) => (
          <div key={label}>
            <span>
              <Icon />
              {label}
            </span>
            <strong>{value}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>

      <section>
        <h2>How the system works</h2>
        <p>
          Signals credit a fixed percentage of your signal balance four times a day. Deposits,
          account transfers, market orders and signal history are all recorded on your BTCUSD
          account, so every balance change has a matching entry in your history.
        </p>
      </section>

      <section className="strategy-steps">
        {STEPS.map((step, i) => (
          <div className="strategy-step" key={step.title}>
            <span>{i + 1}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2>Risk &amp; market information</h2>
        <p>
          Crypto markets are volatile. Prices can move sharply, liquidity varies, and
          leveraged trading can amplify losses. Historical performance and illustrative
          growth models do not predict future returns.
        </p>
      </section>

      <div className="strategy-disclaimer">
        <ShieldCheck />
        <p>
          Signal credits and bonus rewards are promotional credits added to your account
          balance, not investment returns. Trading digital assets can lose value, and no return
          or payout amount is guaranteed.
        </p>
      </div>

      <div className="form-grid">
        <Button variant="gold" size="lg" onClick={() => demo.navigateTab("trade")}>
          Enter a signal
        </Button>
        <Button variant="terminal" size="lg" onClick={() => demo.openWallet("deposit")}>
          Deposit funds
        </Button>
      </div>
    </div>
  );
}