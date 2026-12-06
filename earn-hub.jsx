import { useState } from "react";
import { Gift, Wallet, Trophy, Bitcoin, HelpCircle, CheckCircle2, Zap, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { trophyArt, salaryArt } from "./assets";
import { TransactionHistory } from "./workspace-panels";
import { WHEEL_PRIZES, weeklySalary, REFERRAL_LEVELS } from "./demo-rules";

const SECTIONS = [
  { id: "wheel", label: "Daily wheel", Icon: Gift },
  { id: "salary", label: "Salary", Icon: Wallet },
  { id: "leaders", label: "Leaders", Icon: Trophy },
  { id: "bitcoin", label: "Bitcoin", Icon: Bitcoin },
  { id: "faq", label: "FAQ", Icon: HelpCircle },
];

const LEADERS = [
  { name: "goldwhale", invites: 214, earned: 18420 },
  { name: "satoshi_ge", invites: 168, earned: 14210 },
  { name: "btc.queen", invites: 121, earned: 10980 },
  { name: "tbilisi_trader", invites: 96, earned: 8340 },
  { name: "nika777", invites: 72, earned: 6115 },
  { name: "cryptolasha", invites: 55, earned: 4890 },
  { name: "mari.btc", invites: 41, earned: 3420 },
  { name: "levan_x", invites: 33, earned: 2760 },
];

const FAQ = [
  ["How often can I spin the wheel?", "Each new invite unlocks one spin, which can be used immediately. Small prizes are most likely; every win is added to your balance and bonus history."],
  ["How does the weekly salary work?", "Keep a balance of $500 to receive $100 every week, or $1000 to receive $250 every week."],
  ["How much do I earn per invite?", "Team 1 (direct invites) earns you 25% of their deposit, Team 2 10% and Team 3 5%, plus level bonuses from $200 up to $2000."],
  ["Are there withdrawal fees?", "No. Withdrawals are 0% fee at any time via Tron TRC-20 or BEP-20 USDT."],
  ["Which networks are supported?", "USDT on Tron (TRC-20) and BNB Smart Chain (BEP-20). Always choose the same network as the receiving wallet."],
  ["How are bonuses paid?", "Bonus and signal credits are added to your account balance. Withdrawals are paid out to your TRC-20 or BEP-20 address after our desk reviews the request."],
];

const SEG = 360 / WHEEL_PRIZES.length;

export default function EarnHub({ balance, btcPrice, onCredit, wheel, history }) {
  const [section, setSection] = useState("wheel");
  const { rotation, spinning, prize, invites } = wheel;
  const [claimedWeek, setClaimedWeek] = useState(false);
  const [claimedLevels, setClaimedLevels] = useState([]);
  const salary = weeklySalary(balance);

  return (
    <div className="earn-hub">
      <div className="earn-tabs" role="tablist">
        {SECTIONS.map(({ id, label, Icon }) => (
          <Button
            key={id}
            variant="source"
            size="source"
            role="tab"
            aria-selected={section === id}
            className={section === id ? "earn-tab active" : "earn-tab"}
            onClick={() => setSection(id)}
          >
            <Icon /> <span>{label}</span>
          </Button>
        ))}
      </div>

      {section === "wheel" && (
        <section className="earn-card">
          <h2 className="gold-title">Bonus wheel</h2>
          <p className="earn-copy">Every new friend you invite unlocks one spin.</p>
          <div className="wheel-account">
            <div>
              <span>Account balance</span>
              <strong>${balance.toFixed(2)}</strong>
            </div>
            <div>
              <span>Available spins</span>
              <strong>{wheel.available}</strong>
            </div>
          </div>
          <div className="wheel-credit-line">
            <span>1 invite = 1 spin</span>
            <span>{wheel.inviteSpins} spins</span>
          </div>
          <div className="wheel-wrap">
            <div className="wheel-pointer" aria-hidden />
            <div className="wheel-face">
              <svg viewBox="-100 -100 200 200" className="wheel" style={{ transform: `rotate(${rotation}deg)` }} aria-label="Prize wheel">
                <defs>
                  <linearGradient id="wheel-metal" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" className="wheel-stop-light" />
                    <stop offset=".25" className="wheel-stop-deep" />
                    <stop offset=".5" className="wheel-stop-light" />
                    <stop offset=".75" className="wheel-stop-gold" />
                    <stop offset="1" className="wheel-stop-shadow" />
                  </linearGradient>
                  <radialGradient id="wheel-onyx" cx=".3" cy=".2" r=".9">
                    <stop className="wheel-stop-face" />
                    <stop offset="1" className="wheel-stop-black" />
                  </radialGradient>
                </defs>
                {WHEEL_PRIZES.map((p, i) => {
                  const a0 = ((i * SEG - 90) * Math.PI) / 180;
                  const a1 = (((i + 1) * SEG - 90) * Math.PI) / 180;
                  const mid = i * SEG + SEG / 2;
                  return (
                    <g key={p}>
                      <path
                        d={`M0 0 L${95 * Math.cos(a0)} ${95 * Math.sin(a0)} A95 95 0 0 1 ${95 * Math.cos(a1)} ${95 * Math.sin(a1)} Z`}
                        className={i % 2 ? "wheel-seg dark" : "wheel-seg gold"}
                      />
                      <text transform={`rotate(${mid}) translate(0 -62)`} textAnchor="middle" className={i % 2 ? "wheel-text gold" : "wheel-text dark"}>
                        ${p}
                      </text>
                    </g>
                  );
                })}
                <circle r="95" className="wheel-rim" />
                <circle r="89" className="wheel-inner-rim" />
                {Array.from({ length: 24 }, (_, i) => {
                  const angle = (i * Math.PI) / 12;
                  return <circle key={i} cx={92 * Math.cos(angle)} cy={92 * Math.sin(angle)} r="1.3" className="wheel-stud" />;
                })}
                <circle r="22" className="wheel-hub-rim" />
                <circle r="18" className="wheel-hub" />
                <text y="5" textAnchor="middle" className="wheel-hub-text">₿</text>
              </svg>
            </div>
          </div>
          <Button
            variant="gold"
            size="lg"
            className="w-full wheel-spin-button"
            disabled={spinning || wheel.available === 0}
            onClick={wheel.spin}
          >
            <Gift />
            {spinning ? "Spinning…" : wheel.available === 0 ? "Invite a friend to spin" : "Spin now"}
          </Button>
          {prize !== null && (
            <p role="status" className="form-success">
              <CheckCircle2 />
              You won ${prize}! Added to your balance.
            </p>
          )}
        </section>
      )}

      {section === "wheel" && (
        <section className="earn-card">
          <h2 className="gold-title">Missions</h2>
          <p className="earn-copy">Invite friends to complete each mission and claim its bonus. Invited: {invites}</p>
          {REFERRAL_LEVELS.map((t) => {
            const reached = invites >= t.invites;
            const claimed = claimedLevels.includes(t.level);
            return (
              <div key={t.level} className={reached ? "mission-row reached" : "mission-row"}>
                <div className="mission-head">
                  <span>
                    <strong>Mission {t.level}</strong> · Invite {t.invites} friends
                  </span>
                  {reached && !claimed ? (
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => {
                        setClaimedLevels((c) => [...c, t.level]);
                        onCredit("level", t.level);
                      }}
                    >
                      Claim ${t.bonus}
                    </Button>
                  ) : (
                    <strong className="text-primary">{claimed ? "Claimed" : `$${t.bonus.toLocaleString()}`}</strong>
                  )}
                </div>
                <progress value={Math.min(invites, t.invites)} max={t.invites} />
                <small>
                  {Math.min(invites, t.invites)} / {t.invites}
                </small>
              </div>
            );
          })}
        </section>
      )}

      {section === "salary" && (
        <section className="earn-card">
          <div className="earn-hero">
            <Image src={salaryArt} className="earn-hero-art" alt="Gold bars and Bitcoin coins in a wallet" />
            <div>
              <h2 className="gold-title">Weekly salary</h2>
              <p>Hold a balance and receive a fixed payment every week.</p>
            </div>
          </div>
          <div className="tier-list">
            {[{ min: 500, pay: 100 }, { min: 1000, pay: 250 }].map((t) => (
              <div key={t.min} className={balance >= t.min ? "tier-row reached" : "tier-row"}>
                <span>Balance ${t.min.toLocaleString()}</span>
                <strong>${t.pay} / week</strong>
              </div>
            ))}
          </div>
          <div className="ticket-detail">
            <span>Your balance</span>
            <strong>${balance.toFixed(2)}</strong>
          </div>
          <div className="ticket-detail">
            <span>Your weekly salary</span>
            <strong className="text-primary">${salary}</strong>
          </div>
          <Button
            variant="gold"
            size="lg"
            className="w-full"
            disabled={salary === 0 || claimedWeek}
            onClick={() => {
              setClaimedWeek(true);
              onCredit("salary");
            }}
          >
            {claimedWeek ? "Claimed this week" : salary === 0 ? "Reach $500 to unlock" : `Claim $${salary}`}
          </Button>
        </section>
      )}

      {section === "leaders" && (
        <section className="earn-card">
          <div className="earn-hero">
            <Image src={trophyArt} className="earn-hero-art" alt="Gold trophy with Bitcoin emblem" />
            <div>
              <h2 className="gold-title">Leaderboard</h2>
              <p>Top inviters this month.</p>
            </div>
          </div>
          {LEADERS.map((l, i) => (
            <div key={l.name} className={`leader-row ${i < 3 ? "top" : ""}`}>
              <span className="leader-rank">{i + 1}</span>
              <span className="leader-name">
                <strong>{l.name}</strong>
                <small>{l.invites} invites</small>
              </span>
              <strong className="text-primary">${l.earned.toLocaleString()}</strong>
            </div>
          ))}
        </section>
      )}

      {section === "bitcoin" && (
        <section className="earn-card">
          <h2 className="gold-title">About Bitcoin</h2>
          <div className="ticket-detail">
            <span>Live price</span>
            <strong className="text-primary">${btcPrice.toLocaleString("en-US", { maximumFractionDigits: 2 })}</strong>
          </div>
          {[
            ["Created", "2009 by the pseudonymous Satoshi Nakamoto"],
            ["Max supply", "21,000,000 BTC — fixed forever"],
            ["Block time", "≈ 10 minutes"],
            ["Halving", "Every 210,000 blocks (~4 years) the block reward halves; latest in April 2024"],
            ["Consensus", "Proof of Work (SHA-256)"],
            ["Smallest unit", "1 satoshi = 0.00000001 BTC"],
          ].map(([k, v]) => (
            <div key={k} className="ticket-detail">
              <span>{k}</span>
              <strong>{v}</strong>
            </div>
          ))}
          <p className="earn-copy">
            Bitcoin is a decentralized digital currency secured by thousands of independent nodes. No bank or
            government controls it, and its limited supply is why many call it "digital gold".
          </p>
        </section>
      )}

      {section === "faq" && (
        <section className="earn-card">
          <h2 className="gold-title">Frequently asked questions</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="faq-item">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      )}

      {section === "wheel" && <TransactionHistory items={history.filter((row) => row.kind === "bonus")} />}

      <div className="network-strip">
        <Zap />
        <span>0% withdrawal fee · anytime</span>
        <span className="net-chip">TRC-20</span>
        <span className="net-chip">BEP-20</span>
        <ShieldCheck />
        <span>USDT only</span>
      </div>
    </div>
  );
}