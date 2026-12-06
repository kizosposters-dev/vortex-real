import { ShieldCheck, Bell, Users, ChevronRight, Lock, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { money } from "./use-trading-demo";

export default function AccountPage({ demo }) {
  const { user, logout } = useAuth();
  const account = demo.account;
  const name = user?.full_name?.trim() || user?.email?.split("@")[0] || "Trader";
  const initials = name.slice(0, 2).toUpperCase();
  const memberSince = user?.created_date
    ? new Date(user.created_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

  const menu = [
    { Icon: ShieldCheck, label: "Strategy & risk information", page: "how-it-works" },
    { Icon: Bell, label: "Notifications", page: "notifications" },
    ...(user?.role === "admin" ? [{ Icon: Users, label: "Deposit & payout queue", page: "admin" }] : []),
  ];

  return (
    <div className="standard-content">
      <div className="profile-heading">
        <span className="profile-avatar">{initials}</span>
        <h1>{name}</h1>
        <span className="demo-badge">{user?.role === "admin" ? "ADMIN" : "VERIFIED ACCOUNT"}</span>
      </div>

      <div className="profile-details">
        <div>
          <span>Email</span>
          <strong>{user?.email ?? "—"}</strong>
        </div>
        <div>
          <span>Member since</span>
          <strong>{memberSince}</strong>
        </div>
        <div>
          <span>Funding balance</span>
          <strong>{money(demo.mainBalance)} USDT</strong>
        </div>
        <div>
          <span>Signal balance</span>
          <strong>{money(demo.signalBalance)} USDT</strong>
        </div>
        <div>
          <span>Bitcoin</span>
          <strong>{Number(account?.btc_balance ?? 0).toFixed(6)} BTC</strong>
        </div>
        <div>
          <span>Referral code</span>
          <strong>{demo.myRefCode || "—"}</strong>
        </div>
      </div>

      {menu.map(({ Icon, label, page }) => (
        <Button
          variant="source"
          size="source"
          className="account-menu-row"
          key={page}
          onClick={() => demo.openSubPage(page)}
        >
          <Icon />
          <span>{label}</span>
          <ChevronRight />
        </Button>
      ))}

      <Button variant="terminal" className="w-full" onClick={() => logout()}>
        <LogOut />
        Sign out
      </Button>

      <p className="risk-note">
        <Lock />
        Signed in as {user?.email ?? "your account"}. Never share your password or a code you receive by email.
      </p>
    </div>
  );
}