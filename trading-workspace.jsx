import {
  Gift, Home, LineChart, ArrowLeftRight, Users, Briefcase, Bell, Headphones, Star,
  ClipboardList, ChevronLeft, Menu, Info, UserRound, CheckCircle2, RefreshCw,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTradingDemo } from "./use-trading-demo";
import HomeTab from "./home-tab";
import MarketTab from "./market-tab";
import TradeTab from "./trade-tab";
import WalletTab from "./wallet-tab";
import ReferralsTab from "./referrals-tab";
import EarnHub from "./earn-hub";
import HowItWorksPage from "./how-it-works-page";
import NotificationsPage from "./notifications-page";
import AccountPage from "./account-page";
import AdminPage from "./admin-page";
import { SignalReceiptDialog, WalletDialog } from "./wallet-dialogs";

const NAV = [
  { id: "home", label: "Home", Icon: Home },
  { id: "market", label: "Market", Icon: LineChart },
  { id: "trade", label: "Trade", Icon: ArrowLeftRight },
  { id: "earn", label: "Bonus", Icon: Gift },
  { id: "referrals", label: "Team", Icon: Users },
  { id: "wallet", label: "Wallet", Icon: Briefcase },
];

const headings = {
  "how-it-works": "How it works",
  admin: "Admin console",
  notifications: "Notifications",
  account: "My account",
};

export default function TradingWorkspace() {
  const demo = useTradingDemo();
  const { user } = useAuth();
  const {
    subPage, activeTab, navigateTab, openSubPage, notificationsRead, isFavorite, toggleFavorite,
    registeredModal, setRegisteredModal, mainBalance, btcPrice, transactions, bonusWheel, loading,
  } = demo;
  const initials = (user?.full_name?.trim() || user?.email?.split("@")[0] || "US").slice(0, 2).toUpperCase();

  if (loading) {
    return (
      <div className="exchange-page">
        <div className="exchange-shell">
          <div className="standard-content">
            <div className="empty-state">
              <RefreshCw />
              <span>Loading your account…</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="exchange-page">
      <div className="exchange-shell">
        <header className="exchange-header">
          {subPage ? (
            <Button variant="source" size="source" className="back-heading" onClick={() => openSubPage(null)}>
              <ChevronLeft />
              <span>{headings[subPage]}</span>
            </Button>
          ) : (
            <div className="exchange-brand">
              <span className="brand-coin">V</span>
              <strong>Vortex</strong>
            </div>
          )}

          <div className="header-actions">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu" title="Menu"><Menu /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>All pages</DropdownMenuLabel>
                {NAV.map(({ id, label, Icon }) => (
                  <DropdownMenuItem key={id} onSelect={() => navigateTab(id)}><Icon />{label}</DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => openSubPage("how-it-works")}><Info />How it works</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openSubPage("notifications")}><ClipboardList />Notifications</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openSubPage("account")}><UserRound />Account</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {subPage === "admin" ? null : activeTab === "trade" && !subPage ? (
              <>
                <Button variant="ghost" size="icon" title="Favorite pair" aria-label="Favorite pair" onClick={toggleFavorite}>
                  <Star className={isFavorite ? "fill-primary text-primary" : ""} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Signal orders"
                  aria-label="Signal orders"
                  onClick={() =>
                    document.getElementById("signal-box")?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                >
                  <ClipboardList />
                </Button>
              </>
            ) : !subPage ? (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Strategy and support"
                  aria-label="Strategy and support"
                  onClick={() => openSubPage("how-it-works")}
                >
                  <Headphones />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="notification-button"
                  title="Notifications"
                  aria-label="Notifications"
                  onClick={() => openSubPage("notifications")}
                >
                  <Bell />
                  {!notificationsRead && <span className="notification-dot" />}
                </Button>
                <Button variant="source" size="source" className="account-avatar" title="My account" onClick={() => openSubPage("account")}>
                  {initials}
                </Button>
              </>
            ) : null}
          </div>
        </header>

        <main className="exchange-main" key={subPage ?? activeTab}>
          {!subPage && activeTab === "home" && <HomeTab demo={demo} />}
          {!subPage && activeTab === "market" && <MarketTab demo={demo} />}
          {!subPage && activeTab === "trade" && <TradeTab demo={demo} />}
          {!subPage && activeTab === "wallet" && <WalletTab demo={demo} />}
          {!subPage && activeTab === "referrals" && <ReferralsTab demo={demo} />}
          {!subPage && activeTab === "earn" && (
            <EarnHub
              balance={mainBalance}
              btcPrice={btcPrice}
              onCredit={demo.creditBonus}
              wheel={bonusWheel}
              history={transactions}
            />
          )}

          {subPage === "how-it-works" && <HowItWorksPage demo={demo} />}
          {subPage === "notifications" && <NotificationsPage demo={demo} />}
          {subPage === "account" && <AccountPage demo={demo} />}
          {subPage === "admin" && <AdminPage demo={demo} />}
        </main>

        <nav className="exchange-nav" aria-label="Main navigation">
          {NAV.map(({ id, label, Icon }) => (
            <Button
              variant="source"
              size="source"
              key={id}
              aria-current={!subPage && activeTab === id ? "page" : undefined}
              className={!subPage && activeTab === id ? "nav-item active" : "nav-item"}
              onClick={() => navigateTab(id)}
            >
              <Icon />
              <span>{label}</span>
            </Button>
          ))}
        </nav>
      </div>

      {demo.notice && (
        <div className="notice-toast" role="status">
          <CheckCircle2 />
          <span>{demo.notice}</span>
        </div>
      )}

      <SignalReceiptDialog
        item={registeredModal}
        onClose={() => setRegisteredModal(null)}
        onViewHistory={() => {
          setRegisteredModal(null);
          setTimeout(() => document.getElementById("signal-history")?.scrollIntoView({ behavior: "smooth" }), 100);
        }}
      />
      <WalletDialog demo={demo} />
    </div>
  );
}