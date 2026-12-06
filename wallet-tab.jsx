import { RefreshCw, ArrowDown, ArrowUp, ArrowLeftRight, Shuffle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TransactionHistory } from "./workspace-panels";
import { money } from "./use-trading-demo";

export default function WalletTab({ demo }) {
  const {
    totalBalance, mainBalance, signalBalance, bitcoinBalance, btcPrice, openWallet,
    transactions, setNotice,
  } = demo;

  return (
    <div className="standard-content">
      <div className="page-heading">
        <h1>Assets</h1>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh balances"
          title="Refresh balances"
          onClick={() => setNotice("Balances refreshed.")}
        >
          <RefreshCw />
        </Button>
        <span className="heading-caption">Funding account</span>
      </div>

      <section className="asset-total">
        <span>Total asset value</span>
        <strong>
          {money(totalBalance)} <small>USDT</small>
        </strong>
        <span className="text-muted-foreground">≈ {money(totalBalance)} USD</span>
        <div className="asset-total-actions">
          <Button variant="gold" onClick={() => openWallet("deposit")}>
            <ArrowDown />
            Deposit
          </Button>
          <Button variant="terminal" onClick={() => openWallet("withdraw")}>
            <ArrowUp />
            Withdraw
          </Button>
          <Button variant="terminal" onClick={() => openWallet("transfer")}>
            <ArrowLeftRight />
            Transfer
          </Button>
        </div>
      </section>

      <div className="account-metrics">
        <div>
          <span>Funding USDT</span>
          <strong>{money(mainBalance)}</strong>
        </div>
        <div>
          <span>Signal account</span>
          <strong>{money(signalBalance)}</strong>
        </div>
      </div>

      <section>
        <div className="section-heading">
          <h2>Holdings</h2>
          <Button variant="source" size="source" className="text-primary" onClick={() => openWallet("swap")}>
            <Shuffle className="h-4 w-4" />
            Convert
          </Button>
        </div>
        {[
          { symbol: "USDT", name: "Tether", amount: mainBalance.toFixed(2), value: mainBalance, icon: "₮", color: "bg-positive" },
          { symbol: "BTC", name: "Bitcoin", amount: bitcoinBalance.toFixed(6), value: bitcoinBalance * btcPrice, icon: "₿", color: "bg-primary" },
        ].map((coin) => (
          <div className="holding-row" key={coin.symbol}>
            <span className={`asset-icon ${coin.color}`}>{coin.icon}</span>
            <div className="asset-name">
              <strong>{coin.symbol}</strong>
              <small>{coin.name}</small>
            </div>
            <div className="market-pair-price">
              <strong>{coin.amount}</strong>
              <small>≈ {money(coin.value)} USD</small>
            </div>
          </div>
        ))}
      </section>

      <TransactionHistory items={transactions} />

      <p className="risk-note">
        <ShieldCheck />
        Balances and transactions are stored on your Vortex account. Deposits are credited after the transfer is confirmed.
      </p>
    </div>
  );
}