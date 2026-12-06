import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  convertToBitcoin,
  creditReward,
  getMyAccount,
  placeOrder,
  requestDeposit,
  requestWithdrawal,
  transferFunds,
} from "@/lib/server-fns";
import { postedSignalSlots, nextSignalHour, signalReward, walletAmountError, DEPOSIT_NETWORKS } from "./demo-rules";
import { useBonusWheel } from "./use-bonus-wheel";

const INITIAL_PAIRS = [
  {
    symbol: "BTC/USDT", base: "BTC", quote: "USDT", name: "Bitcoin",
    price: 89420.5, change24h: 2.86, high24h: 90150.0, low24h: 87310.2,
    volume24h: "28,491.42 BTC", turnover24h: "2.54B USDT", iconBg: "bg-primary", iconText: "₿",
  },
  {
    symbol: "ETH/USDT", base: "ETH", quote: "USDT", name: "Ethereum",
    price: 3124.8, change24h: 1.94, high24h: 3180.0, low24h: 3045.1,
    volume24h: "194,210.5 ETH", turnover24h: "606.8M USDT", iconBg: "bg-ethereum", iconText: "Ξ",
  },
  {
    symbol: "XAU/USD", base: "XAU", quote: "USD", name: "Gold Spot",
    price: 2742.35, change24h: 0.78, high24h: 2751.9, low24h: 2718.4,
    volume24h: "84,120 oz", turnover24h: "230.6M USD", iconBg: "bg-gold-deep", iconText: "Au",
  },
  {
    symbol: "SOL/USDT", base: "SOL", quote: "USDT", name: "Solana",
    price: 184.62, change24h: -1.15, high24h: 191.2, low24h: 181.05,
    volume24h: "3.42M SOL", turnover24h: "631.4M USDT", iconBg: "bg-positive", iconText: "S",
  },
  {
    symbol: "XRP/USDT", base: "XRP", quote: "USDT", name: "Ripple",
    price: 1.482, change24h: 4.12, high24h: 1.52, low24h: 1.401,
    volume24h: "412.8M XRP", turnover24h: "611.7M USDT", iconBg: "bg-ripple", iconText: "X",
  },
  {
    symbol: "BNB/USDT", base: "BNB", quote: "USDT", name: "BNB", price: 905.4, change24h: 0,
    high24h: 905.4, low24h: 905.4, volume24h: "—", turnover24h: "—", iconBg: "bg-gold-deep", iconText: "B",
  },
  {
    symbol: "DOGE/USDT", base: "DOGE", quote: "USDT", name: "Dogecoin", price: 0.162, change24h: 0,
    high24h: 0.162, low24h: 0.162, volume24h: "—", turnover24h: "—", iconBg: "bg-primary", iconText: "Ð",
  },
  {
    symbol: "TRX/USDT", base: "TRX", quote: "USDT", name: "TRON", price: 0.287, change24h: 0,
    high24h: 0.287, low24h: 0.287, volume24h: "—", turnover24h: "—", iconBg: "bg-destructive", iconText: "T",
  },
  {
    symbol: "ADA/USDT", base: "ADA", quote: "USDT", name: "Cardano", price: 0.452, change24h: 0,
    high24h: 0.452, low24h: 0.452, volume24h: "—", turnover24h: "—", iconBg: "bg-ethereum", iconText: "A",
  },
];

export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const TEAMS = {
  1: [{ name: "alex_trader", deposit: 500 }, { name: "nino_crypto", deposit: 1000 }, { name: "giorgi_btc", deposit: 200 }],
  2: [{ name: "luka.m", deposit: 300, via: "alex_trader" }, { name: "ana_gold", deposit: 800, via: "nino_crypto" }],
  3: [{ name: "dato_x", deposit: 400, via: "luka.m" }],
};

export const DEPOSIT_ADDRESS = DEPOSIT_NETWORKS[0].address;

const stamp = (iso) => {
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
};

const mapTransaction = (row) => ({
  id: row.id,
  kind: row.kind,
  amount: Number(row.amount ?? 0),
  detail: row.detail ?? "",
  status: row.status ?? "completed",
  timestamp: stamp(row.created_date),
});

const mapOrder = (row) => ({
  id: row.id,
  side: row.side === "sell" ? "Sell" : "Buy",
  pair: row.pair,
  amount: Number(row.amount ?? 0),
  price: Number(row.price ?? 0),
  leverage: Number(row.leverage ?? 1),
  timestamp: stamp(row.created_date),
});

export function useTradingDemo() {
  const [pairs, setPairs] = useState(INITIAL_PAIRS);
  const [activeTab, setActiveTab] = useState("home");
  const [subPage, setSubPage] = useState(null);
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [walletBusy, setWalletBusy] = useState(false);
  const [signalsUsed, setSignalsUsed] = useState(0);
  const [hideBalance, setHideBalance] = useState(false);
  const [selectedPairIndex, setSelectedPairIndex] = useState(0);
  const [showPairDropdown, setShowPairDropdown] = useState(false);
  const [tradeMode, setTradeMode] = useState("Delivery");
  const [chartTab, setChartTab] = useState("Candlestick");
  const [timeframe, setTimeframe] = useState("15m");
  const [liveStats, setLiveStats] = useState({ price: 89420.5, ma5: 89390.12, ma10: 89310.45 });
  const [favorites, setFavorites] = useState(["BTC/USDT"]);
  const [claimedSlots, setClaimedSlots] = useState([]);
  const [clock, setClock] = useState(null);
  const [registeredModal, setRegisteredModal] = useState(null);
  const [walletModal, setWalletModal] = useState(null);
  const [depositNetwork, setDepositNetwork] = useState("trc20");
  const [modalAmount, setModalAmount] = useState("200");
  const [withdrawAddress, setWithdrawAddress] = useState("");
  const [withdrawPin, setWithdrawPin] = useState("");
  const [transferDirection, setTransferDirection] = useState("to-signal");
  const [walletError, setWalletError] = useState("");
  const [copiedKey, setCopiedKey] = useState(null);
  const [notice, setNotice] = useState("");
  const [marketSearch, setMarketSearch] = useState("");
  const [marketFilter, setMarketFilter] = useState("All");
  const [marketSort, setMarketSort] = useState("Default");
  const [notificationsRead, setNotificationsRead] = useState(false);

  const fetchAccount = useServerFn(getMyAccount);
  const callDeposit = useServerFn(requestDeposit);
  const callWithdraw = useServerFn(requestWithdrawal);
  const callTransfer = useServerFn(transferFunds);
  const callSwap = useServerFn(convertToBitcoin);
  const callOrder = useServerFn(placeOrder);
  const callReward = useServerFn(creditReward);

  const refresh = useCallback(async () => {
    const data = await fetchAccount();
    setAccount(data.account);
    setTransactions((data.transactions ?? []).map(mapTransaction));
    setOrders((data.orders ?? []).map(mapOrder));
    setDeposits(data.deposits ?? []);
    setReferrals(data.referrals ?? []);
    setSignalsUsed(Number(data.account?.signals_used ?? 0));
    return data;
  }, [fetchAccount]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    refresh()
      .catch((error) => setNotice(error?.message ?? "Could not load your account."))
      .finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    setClock(new Date());
    const t = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const creditBonus = async (kind, level) => {
    try {
      const result = await callReward({ data: { kind, level } });
      await refresh();
      setNotice(`${result.detail} was added to your balance.`);
      return result.amount;
    } catch (error) {
      setNotice(error?.message ?? "That reward is not available yet.");
      return 0;
    }
  };

  const bonusWheel = useBonusWheel(creditBonus, referrals.length);

  const selectedPair = pairs[selectedPairIndex] ?? pairs[0];

  const filteredPairs = useMemo(() => {
    const filtered = pairs.filter(
      (p) =>
        (p.symbol.toLowerCase().includes(marketSearch.toLowerCase()) ||
          p.name.toLowerCase().includes(marketSearch.toLowerCase())) &&
        (marketFilter !== "Favorites" || favorites.includes(p.symbol)) &&
        (marketFilter !== "Gainers" || p.change24h > 0) &&
        (marketFilter !== "Losers" || p.change24h < 0),
    );
    if (marketSort === "Change") filtered.sort((a, b) => b.change24h - a.change24h);
    if (marketSort === "Price") filtered.sort((a, b) => b.price - a.price);
    return filtered;
  }, [pairs, marketSearch, marketFilter, marketSort, favorites]);

  useEffect(() => {
    const map = {
      BTCUSDT: "BTC/USDT", ETHUSDT: "ETH/USDT", SOLUSDT: "SOL/USDT", XRPUSDT: "XRP/USDT",
      BNBUSDT: "BNB/USDT", DOGEUSDT: "DOGE/USDT", TRXUSDT: "TRX/USDT", ADAUSDT: "ADA/USDT",
    };
    const compact = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : `${(n / 1e6).toFixed(1)}M`);
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(
          `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(JSON.stringify(Object.keys(map)))}`,
        );
        if (!res.ok) return;
        const rows = await res.json();
        if (!alive || !Array.isArray(rows)) return;
        setPairs((prev) =>
          prev.map((pair) => {
            const row = rows.find((r) => map[r.symbol] === pair.symbol);
            if (!row) return pair;
            return {
              ...pair,
              price: Number(row.lastPrice),
              change24h: Number(Number(row.priceChangePercent).toFixed(2)),
              high24h: Number(row.highPrice),
              low24h: Number(row.lowPrice),
              volume24h: `${compact(Number(row.volume))} ${pair.base}`,
              turnover24h: `${compact(Number(row.quoteVolume))} USDT`,
            };
          }),
        );
      } catch {
        /* keep last known prices */
      }
    };
    load();
    const id = setInterval(load, 15000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const livePrice = selectedPair?.price ?? 0;
  useEffect(() => {
    setLiveStats((prev) => ({ ...prev, price: livePrice }));
  }, [livePrice]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const activeDepositNetwork =
    DEPOSIT_NETWORKS.find((net) => net.id === depositNetwork) ?? DEPOSIT_NETWORKS[0];

  const mainBalance = Number(account?.main_balance ?? 0);
  const signalBalance = Number(account?.signal_balance ?? 0);
  const bitcoinBalance = Number(account?.btc_balance ?? 0);
  const btcPrice = pairs[0]?.price ?? 89420.5;
  const totalBalance = mainBalance + bitcoinBalance * btcPrice;
  const isFavorite = selectedPair ? favorites.includes(selectedPair.symbol) : false;
  const myRefCode = account?.referral_code ?? "";

  const signalHistory = useMemo(
    () =>
      transactions
        .filter((row) => row.kind === "signal")
        .map((row) => ({
          id: row.id,
          code: row.detail || "Signal credit",
          day: "Signal",
          direction: "Long",
          prevBalance: 0,
          reward: row.amount,
          newBalance: 0,
          timestamp: row.timestamp,
        })),
    [transactions],
  );

  const navigateTab = (tab) => {
    setSubPage(null);
    setActiveTab(tab);
    setShowPairDropdown(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const openSubPage = (page) => {
    setSubPage(page);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const selectPair = (pair) => {
    setSelectedPairIndex(pairs.findIndex((p) => p.symbol === pair.symbol));
    setLiveStats({ price: pair.price, ma5: pair.price, ma10: pair.price });
    setShowPairDropdown(false);
    navigateTab("trade");
  };

  const toggleFavorite = () =>
    setFavorites((prev) =>
      isFavorite ? prev.filter((p) => p !== selectedPair.symbol) : [...prev, selectedPair.symbol],
    );

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setNotice("Clipboard unavailable. Select and copy the code manually.");
    }
  };

  const openWallet = (action) => {
    setWalletError("");
    setModalAmount(action === "deposit" ? "200" : action === "transfer" ? "50" : "100");
    setWithdrawAddress("");
    setWithdrawPin("");
    setTransferDirection("to-signal");
    setWalletModal(action);
  };

  const handleWalletAction = async () => {
    if (!walletModal) return;
    const amount = Number(modalAmount);
    const available =
      walletModal === "transfer" && transferDirection === "to-funding" ? signalBalance : mainBalance;
    const error = walletAmountError(walletModal, amount, available);
    if (error) {
      setWalletError(error);
      return;
    }
    if (walletModal === "withdraw" && !/^(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40})$/.test(withdrawAddress.trim())) {
      setWalletError("Enter a valid TRC-20 (T…) or BEP-20 (0x…) wallet address.");
      return;
    }
    if (walletModal === "withdraw" && !/^\d{6}$/.test(withdrawPin.trim())) {
      setWalletError("Enter your 6-digit withdrawal code.");
      return;
    }
    setWalletError("");
    setWalletBusy(true);
    try {
      if (walletModal === "deposit") {
        await callDeposit({ data: { amount, network: depositNetwork } });
        setNotice(`Deposit of ${money(amount)} USDT submitted. It is credited once the transfer is confirmed.`);
      }
      if (walletModal === "withdraw") {
        await callWithdraw({ data: { amount, address: withdrawAddress.trim(), pin: withdrawPin.trim() } });
        setNotice(`Withdrawal of ${money(amount)} USDT submitted for payout.`);
      }
      if (walletModal === "transfer") {
        await callTransfer({ data: { direction: transferDirection, amount } });
        setNotice("Transfer between your accounts completed.");
      }
      if (walletModal === "swap") {
        const result = await callSwap({ data: { amount } });
        setNotice(`Converted ${money(amount)} USDT into ${Number(result.received).toFixed(6)} BTC.`);
      }
      await refresh();
      setWalletModal(null);
    } catch (actionError) {
      setWalletError(actionError?.message ?? "The request could not be completed.");
    } finally {
      setWalletBusy(false);
    }
  };

  const claimSignal = async (slotId, hour) => {
    if (slotId && claimedSlots.includes(slotId)) return;
    try {
      const result = await callReward({ data: { kind: "signal" } });
      const stamp = hour ?? new Date().getHours();
      const suffix = slotId ? slotId.replace(/-/g, "").slice(2, 8) : String(Date.now()).slice(-6);
      const item = {
        id: crypto.randomUUID(),
        code: `${String(stamp).padStart(2, "0")}:00 SIG${suffix}`,
        day: `Signal ${signalsUsed + 1}`,
        direction: "Long",
        prevBalance: mainBalance,
        reward: result.amount,
        newBalance: Number((mainBalance + result.amount).toFixed(2)),
        timestamp: new Date().toLocaleString("en-GB"),
      };
      if (slotId) setClaimedSlots((prev) => [...prev, slotId]);
      setRegisteredModal(item);
      await refresh();
    } catch (error) {
      setNotice(error?.message ?? "The signal is not available yet.");
    }
  };

  const onOrder = async (side, amount, price, leverage) => {
    try {
      await callOrder({
        data: {
          pair: selectedPair.symbol,
          side: String(side).toLowerCase() === "sell" ? "sell" : "buy",
          amount,
          leverage: Number(leverage) || 1,
        },
      });
      await refresh();
      setNotice(`${side} ${selectedPair.symbol} filled at the live market price.`);
    } catch (error) {
      setNotice(error?.message ?? "The order was rejected.");
    }
  };

  return {
    pairs, activeTab, subPage, mainBalance, signalBalance, bitcoinBalance, signalsUsed,
    hideBalance, setHideBalance, selectedPairIndex, selectedPair, showPairDropdown, setShowPairDropdown,
    tradeMode, setTradeMode, chartTab, setChartTab, timeframe, setTimeframe, liveStats, setLiveStats,
    favorites, toggleFavorite, claimedSlots, clock, myRefCode, signalHistory, setSignalHistory: () => {},
    registeredModal, setRegisteredModal, walletModal, setWalletModal, modalAmount, setModalAmount,
    depositNetwork, setDepositNetwork, activeDepositNetwork,
    withdrawAddress, setWithdrawAddress, withdrawPin, setWithdrawPin,
    transferDirection, setTransferDirection, walletError,
    setWalletError, copiedKey, notice, setNotice, marketSearch, setMarketSearch, marketFilter,
    setMarketFilter, marketSort, setMarketSort, notificationsRead, setNotificationsRead,
    transactions, orders, deposits, referrals, filteredPairs, btcPrice, totalBalance, isFavorite,
    navigateTab, openSubPage, selectPair, handleCopy, openWallet,
    handleWalletAction, walletBusy, claimSignal, onOrder, creditBonus, bonusWheel,
    account, loading, refresh,
    signalReward, postedSignalSlots, nextSignalHour,
  };
}