import { Search, ChevronRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { brandBanner } from "./assets";
import { money } from "./use-trading-demo";

export default function MarketTab({ demo }) {
  const {
    filteredPairs, marketSearch, setMarketSearch, marketFilter, setMarketFilter,
    marketSort, setMarketSort, selectPair,
  } = demo;

  return (
    <div className="standard-content">
      <div className="page-heading">
        <h1>Market</h1>
        <span className="feed-badge">● Live prices</span>
      </div>

      <Image
        src={brandBanner}
        className="brand-banner"
        alt="BTCUSD global digital asset fund with gold Bitcoin and market chart"
      />

      <div className="market-summary">
        <div>
          <span>Market sentiment</span>
          <strong className="text-positive">Bullish</strong>
        </div>
        <div>
          <span>Top mover</span>
          <strong>
            XRP <small className="text-positive">+4.12%</small>
          </strong>
        </div>
        <div>
          <span>Pairs</span>
          <strong>
            5 <small>available</small>
          </strong>
        </div>
      </div>

      <div className="search-field">
        <Search />
        <input
          aria-label="Search markets"
          value={marketSearch}
          onChange={(e) => setMarketSearch(e.target.value)}
          placeholder="Search pair (e.g. BTC, XAU, ETH)..."
        />
      </div>

      <div className="compact-tabs">
        {["All", "Favorites", "Gainers", "Losers"].map((filter) => (
          <Button
            variant="source"
            size="source"
            key={filter}
            className={marketFilter === filter ? "compact-tab active" : "compact-tab"}
            onClick={() => setMarketFilter(filter)}
          >
            {filter}
          </Button>
        ))}
      </div>

      <div className="section-heading">
        <span className="micro-note">Pair / 24h volume</span>
        <select aria-label="Sort markets" value={marketSort} onChange={(e) => setMarketSort(e.target.value)}>
          <option value="Default">Default order</option>
          <option value="Change">24h change ↓</option>
          <option value="Price">Price ↓</option>
        </select>
      </div>

      <div className="market-list">
        {filteredPairs.map((pair) => (
          <Button
            variant="source"
            size="source"
            className="market-pair-row"
            key={pair.symbol}
            onClick={() => selectPair(pair)}
          >
            <span className={`asset-icon ${pair.iconBg}`}>{pair.iconText}</span>
            <span className="asset-name">
              <strong>{pair.symbol}</strong>
              <small>
                {pair.name} · {pair.turnover24h}
              </small>
            </span>
            <span className="market-pair-price">
              <strong>{money(pair.price)}</strong>
              <span className={pair.change24h >= 0 ? "change-badge positive" : "change-badge negative"}>
                {pair.change24h >= 0 ? "+" : ""}
                {pair.change24h.toFixed(2)}%
              </span>
            </span>
            <ChevronRight className="text-dim-foreground" />
          </Button>
        ))}
        {filteredPairs.length === 0 && (
          <div className="empty-state">
            <Search />
            <strong>No matching markets</strong>
            <span>Try a different pair or filter.</span>
          </div>
        )}
      </div>

      <p className="risk-note">
        <Info />
        Crypto prices and volumes stream from the Binance spot market. Gold is indicative.
      </p>
    </div>
  );
}