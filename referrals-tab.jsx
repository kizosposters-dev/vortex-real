import { Copy, Share2, Gift, UserRound, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { coinArt } from "./assets";
import { EARNING_PERIODS, projectedSignalEarnings } from "./demo-rules";
import { money } from "./use-trading-demo";

const joinedLabel = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "";

export default function ReferralsTab({ demo }) {
  const { myRefCode, clock, copiedKey, handleCopy, bonusWheel, navigateTab, setNotice, transactions, referrals } = demo;
  const bonusTotal = (transactions ?? [])
    .filter((row) => row.kind === "bonus" && row.status !== "rejected")
    .reduce((sum, row) => sum + Math.max(0, row.amount), 0);
  const origin = clock ? window.location.origin : "";
  const inviteLink = `${origin}/register?ref=${myRefCode}`;

  return (
    <div className="standard-content">
      <div className="page-heading">
        <h1>Referrals</h1>
        <span className="heading-caption">Partner overview</span>
      </div>

      <section className="referral-banner">
        <Image src={coinArt} className="coin-artwork" alt="Gold Bitcoin and coins" />
        <span className="section-eyebrow">VORTEX PARTNER PROGRAM</span>
        <h2>
          Grow your
          <br />
          network.
        </h2>
        <p>
          Share your invitation.
          <br />
          Track your team.
        </p>
      </section>

      <div className="referral-code">
        <div>
          <span>Your referral code</span>
          <strong>{myRefCode || "········"}</strong>
        </div>
        <Button variant="gold" disabled={!myRefCode} onClick={() => handleCopy(myRefCode, "referral")}>
          <Copy />
          {copiedKey === "referral" ? "Copied" : "Copy"}
        </Button>
      </div>

      <Button
        variant="terminal"
        className="w-full"
        onClick={async () => {
          try {
            if (navigator.share) {
              await navigator.share({ title: "Vortex", text: "Register with my Vortex invitation", url: inviteLink });
            } else {
              await handleCopy(inviteLink, "invite");
            }
          } catch {
            setNotice("Sharing cancelled.");
          }
        }}
      >
        <Share2 />
        Share invitation
      </Button>

      <div className="referral-metrics">
        <div>
          <strong>{referrals.length}</strong>
          <span>Invited</span>
        </div>
        <div>
          <strong className="text-positive">{bonusWheel.available}</strong>
          <span>Spins ready</span>
        </div>
        <div>
          <strong className="text-primary">{money(bonusTotal)}</strong>
          <span>Bonus USDT</span>
        </div>
      </div>

      <Button variant="gold" className="w-full" onClick={() => navigateTab("earn")}>
        <Gift />Bonus wheel · {bonusWheel.available} spins
      </Button>

      <section className="team-card">
        <div className="section-heading">
          <h2>Invited members</h2>
          <span className="demo-badge">{referrals.length} TOTAL</span>
        </div>
        {referrals.length === 0 ? (
          <p className="micro-note">
            Nobody has joined with your code yet. Share your link and every new member who registers with it appears
            here.
          </p>
        ) : (
          referrals.map((member) => (
            <div className="referral-row" key={member.id}>
              <span className="activity-icon"><UserRound /></span>
              <div className="asset-name">
                <strong>{member.name}</strong>
                <small>Joined {joinedLabel(member.joined)}</small>
              </div>
              <span className="text-primary">Invited</span>
            </div>
          ))
        )}
      </section>

      <section className="team-card">
        <div className="section-heading">
          <h2>Signal earnings calculator</h2>
          <span className="demo-badge">4 × 1.5% / DAY</span>
        </div>
        <div className="earnings-table-wrap">
          <table className="earnings-table">
            <thead>
              <tr><th>Period</th><th>$200</th><th>$500</th><th>$1000</th></tr>
            </thead>
            <tbody>
              {EARNING_PERIODS.map((p) => (
                <tr key={p.label}>
                  <td>{p.label}</td>
                  {[200, 500, 1000].map((b) => (
                    <td key={b}>${money(projectedSignalEarnings(b, p.days))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="micro-note">Simple estimate without compounding, assuming all 4 daily signals are received.</p>
      </section>

      <p className="risk-note">
        <Info />
        The list shows real members who registered with your code. Commissions follow once your invited members
        deposit.
      </p>
    </div>
  );
}