import { ArrowDown, ArrowUp, ArrowLeftRight, Shuffle, Eye, EyeOff, ShieldCheck, Globe, Lock, Sparkles, TrendingUp, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { PerformanceChart, TransactionHistory } from "./workspace-panels";
import PlatformInfo from "./platform-info";
import { homeHeroArt, homeMarketArt, galleryGold, galleryForex, galleryCrypto } from "./assets";
import { money } from "./use-trading-demo";

export default function HomeTab({ demo }) {
  const {
    totalBalance, mainBalance, signalBalance, hideBalance, setHideBalance, pairs, selectPair,
    navigateTab, openWallet, openSubPage, transactions, signalsUsed,
  } = demo;

  return (
    <div className="dashboard-content">
      <div className="page-heading">
        <h1>Wallet</h1>
        <Button
          variant="ghost"
          size="icon"
          aria-label={hideBalance ? "Show balance" : "Hide balance"}
          onClick={() => setHideBalance(!hideBalance)}
        >
          {hideBalance ? <EyeOff /> : <Eye />}
        </Button>
        <span className="heading-caption">Overview</span>
      </div>

      <section className="balance-banner">
        <Image src={homeHeroArt} className="coin-artwork" alt="Gold Bitcoin on a stack of coins" />
        <div className="balance-copy">
          <span className="balance-label">Total asset value</span>
          <h2>
            {hideBalance ? "••••••" : money(totalBalance)} <small>USDT</small>
          </h2>
          <span className="balance-usd">≈ {hideBalance ? "••••••" : money(totalBalance)} USD</span>
          <div className="balance-change">
            <TrendingUp />
            <span>{hideBalance ? "••••" : `${money(mainBalance)} USDT`}</span>
            <small>Available balance</small>
          </div>
        </div>
        <div className="balance-footer">
          <span>Global Digital Asset Fund · Est. 2009</span>
          <ShieldCheck />
        </div>
      </section>

      <div className="wallet-actions">
        {[
          { id: "deposit", label: "Deposit", sub: "Add funds", Icon: ArrowDown },
          { id: "withdraw", label: "Withdraw", sub: "Cash out", Icon: ArrowUp },
          { id: "transfer", label: "Transfer", sub: "Internal", Icon: ArrowLeftRight },
          { id: "swap", label: "Swap", sub: "Convert", Icon: Shuffle },
        ].map(({ id, label, sub, Icon }) => (
          <Button variant="terminal" size="source" key={id} className="wallet-action" onClick={() => openWallet(id)}>
            <Icon />
            <strong>{label}</strong>
            <span>{sub}</span>
          </Button>
        ))}
      </div>

      <section className="market-banner">
        <Image src={homeMarketArt} className="coin-artwork" alt="Gold world market map with trading charts" />
        <div className="market-banner-copy">
          <span className="section-eyebrow">VORTEX GLOBAL MARKETS</span>
          <h2>
            Global markets
            <br />
            in your hands
          </h2>
          <p>Forex · Gold · Crypto</p>
          <span>One-stop trading</span>
          <Button variant="source" size="source" className="banner-link" onClick={() => openSubPage("how-it-works")}>
            Explore our strategy <ChevronRight />
          </Button>
        </div>
      </section>

      <div className="home-gallery">
        {[
          { src: galleryGold, label: "GOLD" },
          { src: galleryForex, label: "FOREX" },
          { src: galleryCrypto, label: "CRYPTO" },
        ].map((item) => (
          <figure key={item.label}>
            <Image src={item.src} className="home-gallery-art" alt={`${item.label} market artwork`} />
            <figcaption>{item.label}</figcaption>
          </figure>
        ))}
      </div>

      <div className="signal-shortcut">
        <span className="signal-shortcut-icon">
          <Sparkles />
        </span>
        <div>
          <span>Vortex Daily Signals</span>
          <strong>1.5% per signal · 13:00 16:00 19:00 21:00</strong>
          <small>Signal balance: {money(signalBalance)} USDT</small>
        </div>
        <Button
          variant="gold"
          size="sm"
          onClick={() => {
            navigateTab("trade");
            setTimeout(() => document.getElementById("signal-box")?.scrollIntoView({ behavior: "smooth" }), 100);
          }}
        >
          Enter Code
        </Button>
      </div>

      <div className="account-metrics">
        <div>
          <span>Funding account</span>
          <strong>
            {hideBalance ? "••••" : money(mainBalance)} <small>USDT</small>
          </strong>
        </div>
        <div>
          <span>Signals executed</span>
          <strong>
            {signalsUsed}
            <small> total</small>
          </strong>
        </div>
      </div>

      <PerformanceChart signalBalance={signalBalance} />

      <section>
        <div className="section-heading">
          <h2>Market overview</h2>
          <Button variant="source" size="source" className="text-primary" onClick={() => navigateTab("market")}>
            View all <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {pairs.slice(0, 3).map((pair) => (
          <Button
            variant="source"
            size="source"
            className="overview-market-row"
            key={pair.symbol}
            onClick={() => selectPair(pair)}
          >
            <span className={`asset-icon ${pair.iconBg}`}>{pair.iconText}</span>
            <span className="asset-name">
              <strong>{pair.symbol}</strong>
              <small>{pair.name}</small>
            </span>
            <strong>{money(pair.price)}</strong>
            <span className={pair.change24h >= 0 ? "text-positive" : "text-destructive"}>
              {pair.change24h >= 0 ? "+" : ""}
              {pair.change24h}%
            </span>
          </Button>
        ))}
      </section>

      <TransactionHistory items={transactions.slice(0, 4)} />

      <PlatformInfo />

      <div className="security-strip">
        <ShieldCheck />
        <span>Live account</span>
        <Globe />
        <span>Global markets</span>
        <Lock />
        <span>USDT balances</span>
      </div>
    </div>
  );
}