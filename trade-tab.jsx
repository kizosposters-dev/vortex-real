import { ChevronDown, ChevronRight, Shuffle, Check, Zap, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketPanel, OrderTicket } from "./workspace-panels";
import LiveCandlestickChart from "./live-chart";
import { SIGNAL_HOURS, signalReward, postedSignalSlots, nextSignalHour } from "./demo-rules";
import { money } from "./use-trading-demo";

export default function TradeTab({ demo }) {
  const {
    pairs, selectedPair, showPairDropdown, setShowPairDropdown, selectPair, tradeMode, setTradeMode,
    chartTab, setChartTab, timeframe, setTimeframe, liveStats, setLiveStats, mainBalance, openWallet,
    onOrder, signalBalance, clock, claimedSlots, claimSignal, signalHistory, setRegisteredModal,
    orders, openSubPage,
  } = demo;

  return (
    <div className="trade-content">
      <div className="pair-selector">
        <Button
          variant="source"
          size="source"
          className="pair-selector-button"
          aria-label="Select trading pair"
          onClick={() => setShowPairDropdown(!showPairDropdown)}
        >
          <span className={`asset-icon small ${selectedPair.iconBg}`}>{selectedPair.iconText}</span>
          <strong>{selectedPair.symbol}</strong>
          <ChevronDown />
        </Button>
        <span className={selectedPair.change24h >= 0 ? "change-badge positive" : "change-badge negative"}>
          {selectedPair.change24h >= 0 ? "+" : ""}
          {selectedPair.change24h}%
        </span>
        {showPairDropdown && (
          <div className="pair-dropdown">
            {pairs.map((pair) => (
              <Button variant="source" size="source" key={pair.symbol} onClick={() => selectPair(pair)}>
                <strong>{pair.symbol}</strong>
                <span>{money(pair.price)}</span>
              </Button>
            ))}
          </div>
        )}
      </div>

      <div className="trade-mode-tabs">
        {["Delivery", "Perpetual", "Spot", "Convert"].map((mode) => (
          <Button
            variant="source"
            size="source"
            key={mode}
            className={tradeMode === mode ? "trade-mode active" : "trade-mode"}
            onClick={() => setTradeMode(mode)}
          >
            {mode}
          </Button>
        ))}
      </div>

      {tradeMode === "Convert" ? (
        <section className="convert-panel">
          <Shuffle />
          <h2>Convert USDT to Bitcoin</h2>
          <p className="text-muted-foreground">Funding balance: {money(mainBalance)} USDT</p>
          <div className="conversion-rate">1 BTC = {money(demo.btcPrice)} USDT</div>
          <Button variant="gold" size="lg" onClick={() => openWallet("swap")}>
            Convert assets
          </Button>
          <p className="micro-note">Conversion at the live BTC price · no fees</p>
        </section>
      ) : (
        <>
          <section className="price-overview">
            <div>
              <span>
                Latest price <small>· Live market</small>
              </span>
              <h1>{money(liveStats.price)}</h1>
              <span className="text-muted-foreground">
                ≈ {money(liveStats.price)} {selectedPair.quote}
              </span>
              <small className="mark-price">Mark price {(liveStats.price * 0.9998).toFixed(2)}</small>
            </div>
            <div className="price-stats">
              <div>
                <span>24h High</span>
                <strong>{money(selectedPair.high24h)}</strong>
              </div>
              <div>
                <span>24h Low</span>
                <strong>{money(selectedPair.low24h)}</strong>
              </div>
              <div>
                <span>24h Volume</span>
                <strong>{selectedPair.volume24h.split(" ")[0]}</strong>
              </div>
              <div>
                <span>24h Turnover</span>
                <strong>{selectedPair.turnover24h.split(" ")[0]}</strong>
              </div>
            </div>
          </section>

          <div className="chart-tabs">
            {["Candlestick", "Order Book", "Trades", "Depth"].map((tab) => (
              <Button
                variant="source"
                size="source"
                key={tab}
                className={chartTab === tab ? "compact-tab active" : "compact-tab"}
                onClick={() => setChartTab(tab)}
              >
                {tab}
              </Button>
            ))}
          </div>

          {chartTab === "Candlestick" ? (
            <>
              <div className="timeframe-tabs">
                {["1m", "5m", "15m", "30m", "1h", "4h", "1d", "1w", "1M"].map((tf) => (
                  <Button
                    variant="source"
                    size="source"
                    key={tf}
                    className={timeframe === tf ? "timeframe active" : "timeframe"}
                    onClick={() => setTimeframe(tf)}
                  >
                    {tf}
                  </Button>
                ))}
              </div>
              <div className="ma-legend">
                <span>MA (5,10)</span>
                <span className="text-ma-short">MA5: {liveStats.ma5.toFixed(2)}</span>
                <span className="text-ma-long">MA10: {liveStats.ma10.toFixed(2)}</span>
              </div>
              <LiveCandlestickChart
                basePrice={selectedPair.price}
                timeframe={timeframe}
                onPriceUpdate={(price, ma5, ma10) => setLiveStats({ price, ma5, ma10 })}
              />
            </>
          ) : (
            <MarketPanel view={chartTab} price={liveStats.price} base={selectedPair.base} quote={selectedPair.quote} />
          )}

          {tradeMode !== "Delivery" && (
            <OrderTicket
              key={`${selectedPair.symbol}-${tradeMode}`}
              mode={tradeMode}
              base={selectedPair.base}
              price={liveStats.price}
              available={mainBalance}
              onOrder={onOrder}
            />
          )}
        </>
      )}

      <section id="signal-box" className="signal-section">
        <div className="section-heading">
          <h2>Trade Signals</h2>
          <Button variant="source" size="source" className="text-primary" onClick={() => openSubPage("how-it-works")}>
            Strategy Guide <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <p className="signal-description">
          Signals are posted automatically every day at 13:00, 16:00, 19:00 and 21:00. Each signal pays
          <span className="text-positive"> 1.5%</span> of your balance: ${money(mainBalance)} pays{" "}
          <span className="text-positive">${money(signalReward(mainBalance))}</span>.
        </p>
        <div className="signal-account">
          <div>
            <span>BALANCE</span>
            <strong>
              {money(mainBalance)} <small>USDT</small>
            </strong>
          </div>
          <div>
            <span>NEXT SIGNAL · 1.5%</span>
            <strong>{money(signalReward(mainBalance))}</strong>
          </div>
        </div>
        <div className="signal-slots">
          {SIGNAL_HOURS.map((hour) => {
            const slot = clock ? postedSignalSlots(clock).find((x) => x.hour === hour) : undefined;
            const claimed = slot ? claimedSlots.includes(slot.id) : false;
            return (
              <div key={hour} className={slot ? "signal-slot posted" : "signal-slot"}>
                <strong>{hour}:00</strong>
                {slot ? (
                  <Button
                    variant={claimed ? "terminal" : "gold"}
                    size="sm"
                    disabled={claimed}
                    onClick={() => claimSignal(slot.id, hour)}
                  >
                    {claimed ? <><Check />Received</> : <><Zap />Receive</>}
                  </Button>
                ) : (
                  <small>{clock && hour === nextSignalHour(clock) ? "Next signal" : "Waiting"}</small>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="signal-history" id="signal-history">
        <div className="section-heading">
          <h2>Signal execution history</h2>
          <span className="micro-note">{signalHistory.length} records</span>
        </div>
        {signalHistory.length === 0 && (
          <p className="micro-note">No signals received yet. Receive one above and it is listed here.</p>
        )}
        {signalHistory.map((item) => (
          <div className="signal-history-row" key={item.id}>
            <Button
              variant="source"
              size="source"
              className="signal-history-open"
              onClick={() => setRegisteredModal(item)}
            >
              <span className="activity-icon positive">
                <TrendingUp />
              </span>
              <span className="asset-name">
                <strong>{item.code}</strong>
                <small>
                  {item.day} · {item.timestamp}
                </small>
              </span>
              <span className="text-positive">
                +{item.reward.toFixed(2)}
                <small> USDT</small>
              </span>
              <ChevronRight className="h-4 w-4 text-dim-foreground" />
            </Button>
            <Button variant="terminal" size="sm" onClick={() => claimSignal(null, undefined)}>
              <Zap />
              Repeat
            </Button>
          </div>
        ))}
      </section>

      {orders.length > 0 && (
        <section className="orders-section">
          <div className="section-heading">
            <h2>Order history</h2>
            <span>{orders.length}</span>
          </div>
          {orders.map((order) => (
            <div className="order-history-row" key={order.id}>
              <div>
                <strong className={order.side === "Buy" ? "text-positive" : "text-destructive"}>
                  {order.side} {order.pair}
                </strong>
                <small>
                  {money(order.amount)} USDT · {order.leverage}×
                </small>
              </div>
              <div>
                <strong>{money(order.price)}</strong>
                <small>Filled</small>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}