import { useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { ArrowDown, ArrowUp, ArrowLeftRight, Shuffle, Download, CheckCircle2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tradeAmountError } from "./demo-rules";

export function TransactionHistory({ items }) {
  const [filter, setFilter] = useState("All");
  const kindFor = {
    Deposit: "deposit", Withdraw: "withdrawal", Transfer: "transfer", Swap: "swap",
    Signal: "signal", Trade: "order", Bonus: "bonus",
  };
  const rows = items.filter((row) => filter === "All" || row.kind === kindFor[filter]);

  const exportHistory = () => {
    const csv = [
      "Type,USDT,Date,Details",
      ...rows.map((row) =>
        [row.kind, row.amount.toFixed(2), row.timestamp, row.detail]
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "btcusd-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="activity-section">
      <div className="section-heading">
        <h2>Transaction history</h2>
        <Button variant="ghost" size="icon" title="Export transactions" aria-label="Export transactions" onClick={exportHistory}>
          <Download />
        </Button>
      </div>
      <div className="compact-tabs">
        {["All", "Deposit", "Withdraw", "Transfer", "Swap", "Signal", "Trade", "Bonus"].map((tab) => (
          <Button
            key={tab}
            variant="source"
            size="source"
            className={filter === tab ? "compact-tab active" : "compact-tab"}
            onClick={() => setFilter(tab)}
          >
            {tab}
          </Button>
        ))}
      </div>
      <div className="activity-list">
        {rows.map((row) => {
          const Icon =
            row.kind === "deposit" ? ArrowDown
              : row.kind === "withdraw" ? ArrowUp
                : row.kind === "transfer" ? ArrowLeftRight
                  : row.kind === "swap" ? Shuffle
                    : TrendingUp;
          return (
            <div className="activity-row" key={row.id}>
              <span className={`activity-icon ${row.amount >= 0 ? "positive" : ""}`}>
                <Icon />
              </span>
              <div className="activity-description">
                <strong className="capitalize">{row.kind}</strong>
                <span>{row.detail}</span>
                <small>{row.timestamp}</small>
              </div>
              <div className="activity-amount">
                <strong className={row.amount > 0 ? "text-positive" : "text-foreground"}>
                  {row.amount > 0 ? "+" : ""}
                  {row.amount.toFixed(2)}
                </strong>
                <span>USDT</span>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && (
          <div className="empty-state">
            No {filter === "All" ? "" : filter.toLowerCase()} transactions yet.
          </div>
        )}
      </div>
    </section>
  );
}

export function MarketPanel({ view, price, base, quote }) {
  const depth = Array.from({ length: 21 }, (_, i) => ({
    price: Number((price * (0.99 + i * 0.001)).toFixed(2)),
    bids: i <= 10 ? (10 - i) * 2.4 + 1 : null,
    asks: i >= 10 ? (i - 10) * 2.1 + 1 : null,
  }));

  if (view === "Depth") {
    return (
      <div className="depth-panel">
        <div className="section-heading">
          <span className="text-positive">Buy depth</span>
          <span className="text-destructive">Sell depth</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={depth}>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis
              dataKey="price"
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              tickFormatter={(value) => Number(value).toFixed(0)}
              minTickGap={45}
            />
            <YAxis hide />
            <Tooltip contentStyle={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
            <Area dataKey="bids" stroke="var(--positive)" fill="var(--positive)" fillOpacity={0.15} isAnimationActive={false} />
            <Area dataKey="asks" stroke="var(--destructive)" fill="var(--destructive)" fillOpacity={0.15} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
        <p className="micro-note">Cumulative liquidity · {base}/{quote}</p>
      </div>
    );
  }

  if (view === "Trades")
    return (
      <div className="market-table">
        <div className="market-table-head">
          <span>Price ({quote})</span>
          <span>Amount ({base})</span>
          <span>Time · UTC</span>
        </div>
        {Array.from({ length: 12 }, (_, i) => (
          <div className="market-table-row" key={i}>
            <span className={i % 3 ? "text-positive" : "text-destructive"}>
              {(price * (1 + Math.sin(i) * 0.0003)).toFixed(2)}
            </span>
            <span>{(0.014 + i * 0.018).toFixed(4)}</span>
            <span>14:{String(35 - i).padStart(2, "0")}:08</span>
          </div>
        ))}
        <p className="micro-note">Recent executions</p>
      </div>
    );

  return (
    <div className="market-table">
      <div className="market-table-head">
        <span>Price ({quote})</span>
        <span>Amount ({base})</span>
        <span>Total</span>
      </div>
      {Array.from({ length: 6 }, (_, i) => (
        <div className="book-row ask" key={`a${i}`}>
          <progress value={6 - i} max={8} />
          <div className="market-table-row">
            <span className="text-destructive">{(price * (1 + (6 - i) * 0.00012)).toFixed(2)}</span>
            <span>{(0.22 + i * 0.13).toFixed(4)}</span>
            <span>{(1.18 + i * 0.41).toFixed(3)}</span>
          </div>
        </div>
      ))}
      <div className="book-mid">
        <strong className="text-primary">{price.toFixed(2)}</strong>
        <span>Spread 0.024%</span>
      </div>
      {Array.from({ length: 6 }, (_, i) => (
        <div className="book-row bid" key={`b${i}`}>
          <progress value={i + 1} max={8} />
          <div className="market-table-row">
            <span className="text-positive">{(price * (1 - (i + 1) * 0.00012)).toFixed(2)}</span>
            <span>{(0.31 + i * 0.17).toFixed(4)}</span>
            <span>{(1.26 + i * 0.48).toFixed(3)}</span>
          </div>
        </div>
      ))}
      <p className="micro-note">Order book</p>
    </div>
  );
}

export function OrderTicket({ mode, base, price, available, onOrder }) {
  const [side, setSide] = useState("Buy");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("Market");
  const [limitPrice, setLimitPrice] = useState(price.toFixed(2));
  const [leverage, setLeverage] = useState("1");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const orderPrice = type === "Limit" ? Number(limitPrice) : price;

  const submit = () => {
    const validation = tradeAmountError(Number(amount), available);
    if (validation) {
      setError(validation);
      setSuccess("");
      return;
    }
    if (!Number.isFinite(orderPrice) || orderPrice <= 0) {
      setError("Enter a valid limit price.");
      return;
    }
    setError("");
    onOrder(side, Number(amount), orderPrice, mode === "Perpetual" ? Number(leverage) : 1);
    setSuccess(`${side} ${type.toLowerCase()} order filled at the live market price.`);
    setAmount("");
  };

  return (
    <section className="order-ticket">
      <div className="section-heading">
        <h2>{mode === "Perpetual" ? "Perpetual order" : "Spot order"}</h2>
        <span className="demo-badge">SIMULATED</span>
      </div>
      <div className="order-side">
        <Button variant={side === "Buy" ? "buy" : "terminal"} onClick={() => setSide("Buy")}>Buy / Long</Button>
        <Button variant={side === "Sell" ? "sell" : "terminal"} onClick={() => setSide("Sell")}>Sell / Short</Button>
      </div>
      <div className="form-grid">
        <label>
          Order type
          <select aria-label="Order type" value={type} onChange={(e) => setType(e.target.value)}>
            <option>Market</option>
            <option>Limit</option>
          </select>
        </label>
        {mode === "Perpetual" && (
          <label>
            Leverage
            <select aria-label="Leverage" value={leverage} onChange={(e) => setLeverage(e.target.value)}>
              {["1", "2", "5", "10"].map((value) => (
                <option value={value} key={value}>{value}×</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {type === "Limit" && (
        <label className="field-label">
          Limit price (USDT)
          <input aria-label="Limit price" type="number" value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} />
        </label>
      )}
      <label className="field-label">
        Order amount (USDT)
        <input
          aria-label="Order amount"
          type="number"
          placeholder="0.00"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError("");
            setSuccess("");
          }}
        />
      </label>
      <div className="amount-presets">
        {[25, 50, 75, 100].map((percent) => (
          <Button key={percent} variant="terminal" size="sm" onClick={() => setAmount(((available * percent) / 100).toFixed(2))}>
            {percent}%
          </Button>
        ))}
      </div>
      <div className="ticket-detail">
        <span>Available</span>
        <strong>{available.toFixed(2)} USDT</strong>
      </div>
      <div className="ticket-detail">
        <span>Est. quantity</span>
        <strong>
          {(((Number(amount) || 0) * (mode === "Perpetual" ? Number(leverage) : 1)) / (orderPrice || price)).toFixed(6)} {base}
        </strong>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {success && (
        <p role="status" className="form-success">
          <CheckCircle2 />
          {success}
        </p>
      )}
      <Button variant={side === "Buy" ? "buy" : "sell"} size="lg" className="w-full" onClick={submit}>
        {side} {base} · Filled
      </Button>
    </section>
  );
}

export function PerformanceChart({ signalBalance }) {
  const [period, setPeriod] = useState("1W");
  const count = period === "1W" ? 7 : 30;
  const data = Array.from({ length: count }, (_, i) => ({
    day: i + 1,
    balance: Number((signalBalance * (0.74 + (i / (count - 1)) * 0.26)).toFixed(2)),
  }));

  return (
    <section className="performance-section">
      <div className="section-heading">
        <h2>Signal performance</h2>
        <div className="compact-tabs">
          {["1W", "1M"].map((p) => (
            <Button
              key={p}
              variant="source"
              size="source"
              onClick={() => setPeriod(p)}
              className={period === p ? "compact-tab active" : "compact-tab"}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>
      <div className="performance-total">
        <strong>
          {signalBalance.toFixed(2)} <small>USDT</small>
        </strong>
        <span className="text-positive">Balance curve</span>
      </div>
      <div className="performance-chart">
        <ResponsiveContainer width="100%" height={130}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="performance-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <YAxis domain={["dataMin", "dataMax"]} hide />
            <Tooltip contentStyle={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} />
            <Area type="monotone" dataKey="balance" stroke="var(--primary)" fill="url(#performance-fill)" strokeWidth={2} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}