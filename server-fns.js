import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  DEPOSIT_NETWORKS,
  MIN_DEPOSIT,
  REFERRAL_LEVELS,
  pickWheelPrize,
  signalReward,
  weeklySalary,
} from "@/components/trading/demo-rules";

const SYMBOLS = {
  "BTC/USDT": "BTCUSDT",
  "ETH/USDT": "ETHUSDT",
  "XRP/USDT": "XRPUSDT",
  "SOL/USDT": "SOLUSDT",
  "BNB/USDT": "BNBUSDT",
  "DOGE/USDT": "DOGEUSDT",
  "TRX/USDT": "TRXUSDT",
  "ADA/USDT": "ADAUSDT",
};

const money = (value) => Number(Number(value).toFixed(2));
const qty = (value) => Number(Number(value).toFixed(8));
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

/** The withdrawal PIN is never stored as typed: only its digest is kept on the account. */
async function hashPin(pin) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`btcusd:${pin}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Prices come from the exchange feed on the server, never from the browser. */
async function marketPrice(pair) {
  const symbol = SYMBOLS[pair];
  if (!symbol) throw fail("Unsupported market.");
  const res = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw fail("Live price feed is unavailable right now. Try again in a moment.", 503);
  const body = await res.json();
  const price = Number(body?.price);
  if (!Number.isFinite(price) || price <= 0) throw fail("Live price feed returned no price.", 503);
  return price;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newReferralCode() {
  for (;;) {
    let code = "";
    for (let i = 0; i < 8; i += 1) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (/[A-Z]/.test(code) && /\d/.test(code)) return code;
  }
}

async function findAccount(base44, userId) {
  const rows = await base44.entities.Account.filter({ user_id: userId });
  return rows[0] ?? null;
}

async function ensureAccount(base44, user) {
  const existing = await findAccount(base44, user.id);
  if (existing) return existing;
  return base44.entities.Account.create({
    user_id: user.id,
    email: user.email ?? "",
    main_balance: 0,
    signal_balance: 0,
    btc_balance: 0,
    holdings: {},
    referral_code: newReferralCode(),
    signals_used: 0,
    levels_claimed: [],
  });
}

function requireAdmin(user) {
  if (user?.role !== "admin") throw fail("Only platform admins can do that.", 403);
}

const cooldownLeft = (lastIso, ms) => {
  if (!lastIso) return 0;
  const last = new Date(lastIso).getTime();
  if (!Number.isFinite(last)) return 0;
  return Math.max(0, last + ms - Date.now());
};

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44().asServiceRole;
    const user = context.user;
    const account = await ensureAccount(base44, user);
    const [transactions, deposits, orders, invited] = await Promise.all([
      base44.entities.Transaction.filter({ user_id: user.id }, { sort: "-created_date", limit: 40 }),
      base44.entities.DepositRequest.filter({ user_id: user.id }, { sort: "-created_date", limit: 20 }),
      base44.entities.Order.filter({ user_id: user.id }, { sort: "-created_date", limit: 20 }),
      account.referral_code
        ? base44.entities.Account.filter({ referred_by: account.referral_code }, { sort: "-created_date", limit: 100 })
        : Promise.resolve({ items: [] }),
    ]);
    const { withdrawal_pin_hash: _pinHash, ...safeAccount } = account;
    return {
      account: safeAccount,
      referrals: (invited.items ?? []).map((row) => ({
        id: row.id,
        name: row.full_name || "New member",
        joined: row.created_date,
      })),
      transactions: transactions.items ?? [],
      deposits: deposits.items ?? [],
      orders: orders.items ?? [],
      user: {
        id: user.id,
        email: user.email ?? "",
        full_name: user.full_name ?? "",
        role: user.role ?? "user",
      },
    };
  });

export const requestDeposit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      amount: z.number().min(MIN_DEPOSIT, `Minimum deposit is $${MIN_DEPOSIT}.`).max(1_000_000),
      network: z.enum(["trc20", "bep20"]),
      tx_hash: z.string().trim().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const user = context.user;
    await ensureAccount(base44, user);
    const network = DEPOSIT_NETWORKS.find((net) => net.id === data.network);
    const amount = money(data.amount);
    const transaction = await base44.entities.Transaction.create({
      user_id: user.id,
      kind: "deposit",
      amount,
      detail: `${network.label} deposit`,
      status: "pending",
      network: network.label,
      tx_hash: data.tx_hash ?? "",
    });
    const deposit = await base44.entities.DepositRequest.create({
      user_id: user.id,
      user_email: user.email ?? "",
      network: network.id,
      network_label: network.label,
      address: network.address,
      amount,
      tx_hash: data.tx_hash ?? "",
      status: "pending",
      transaction_id: transaction.id,
    });
    return { deposit, transaction };
  });

export const requestWithdrawal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      amount: z.number().positive().max(1_000_000),
      address: z.string().trim().min(10).max(80),
      pin: z.string().trim().max(12).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const account = await ensureAccount(base44, context.user);
    const amount = money(data.amount);
    if (!/^(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40})$/.test(data.address)) {
      throw fail("Enter a valid TRC-20 (T…) or BEP-20 (0x…) wallet address.");
    }
    if (account.withdrawal_pin_hash) {
      if (!/^\d{6}$/.test(data.pin ?? "")) throw fail("Enter your 6-digit withdrawal code.");
      if ((await hashPin(data.pin)) !== account.withdrawal_pin_hash) {
        throw fail("That withdrawal code is not correct.", 403);
      }
    }
    if (amount > account.main_balance) throw fail("Insufficient available USDT balance.");
    await base44.entities.Account.update(account.id, {
      main_balance: money(account.main_balance - amount),
    });
    const transaction = await base44.entities.Transaction.create({
      user_id: context.user.id,
      kind: "withdrawal",
      amount: -amount,
      detail: `Withdrawal to ${data.address.slice(0, 6)}…${data.address.slice(-4)}`,
      status: "pending",
      network: data.address.startsWith("T") ? "TRON (TRC-20)" : "BNB Smart Chain (BEP-20)",
    });
    return transaction;
  });

export const transferFunds = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ direction: z.enum(["to-signal", "to-funding"]), amount: z.number().positive() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const account = await ensureAccount(base44, context.user);
    const amount = money(data.amount);
    const toSignal = data.direction === "to-signal";
    const from = toSignal ? account.main_balance : account.signal_balance;
    if (amount > from) throw fail("Insufficient available USDT balance.");
    await base44.entities.Account.update(account.id, {
      main_balance: money(toSignal ? account.main_balance - amount : account.main_balance + amount),
      signal_balance: money(toSignal ? account.signal_balance + amount : account.signal_balance - amount),
    });
    await base44.entities.Transaction.create({
      user_id: context.user.id,
      kind: "transfer",
      amount: 0,
      detail: toSignal ? "Funding → Signal account" : "Signal → Funding account",
      status: "completed",
    });
    return { amount, direction: data.direction };
  });

export const convertToBitcoin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ amount: z.number().positive() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const account = await ensureAccount(base44, context.user);
    const amount = money(data.amount);
    if (amount > account.main_balance) throw fail("Insufficient available USDT balance.");
    const price = await marketPrice("BTC/USDT");
    const received = qty(amount / price);
    await base44.entities.Account.update(account.id, {
      main_balance: money(account.main_balance - amount),
      btc_balance: qty(account.btc_balance + received),
    });
    await base44.entities.Transaction.create({
      user_id: context.user.id,
      kind: "swap",
      amount: 0,
      detail: `${amount.toFixed(2)} USDT → ${received.toFixed(6)} BTC`,
      status: "completed",
    });
    return { received, price };
  });

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      pair: z.string().refine((value) => Boolean(SYMBOLS[value]), "Unsupported market."),
      side: z.enum(["buy", "sell"]),
      amount: z.number().positive().max(1_000_000),
      leverage: z.number().min(1).max(100).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const account = await ensureAccount(base44, context.user);
    const amount = money(data.amount);
    const price = await marketPrice(data.pair);
    const base = data.pair.split("/")[0];
    const size = qty(amount / price);
    const holdings = { ...(account.holdings ?? {}) };
    const held = Number(holdings[base] ?? 0);

    if (data.side === "buy") {
      if (amount > account.main_balance) throw fail("Insufficient available USDT balance.");
      holdings[base] = qty(held + size);
      await base44.entities.Account.update(account.id, {
        main_balance: money(account.main_balance - amount),
        holdings,
      });
    } else {
      if (size > held) throw fail(`You do not hold enough ${base} to sell that amount.`);
      holdings[base] = qty(held - size);
      await base44.entities.Account.update(account.id, {
        main_balance: money(account.main_balance + amount),
        holdings,
      });
    }

    const order = await base44.entities.Order.create({
      user_id: context.user.id,
      pair: data.pair,
      side: data.side,
      amount,
      price,
      quantity: size,
      leverage: data.leverage ?? 1,
      status: "filled",
    });
    await base44.entities.Transaction.create({
      user_id: context.user.id,
      kind: "order",
      amount: data.side === "buy" ? -amount : amount,
      detail: `${data.side === "buy" ? "Buy" : "Sell"} ${data.pair} · ${size} ${base} @ ${price}`,
      status: "completed",
    });
    return order;
  });

const REWARD_KINDS = z.enum(["wheel", "salary", "signal", "level"]);

export const creditReward = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: REWARD_KINDS, level: z.number().int().min(1).max(5).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const account = await ensureAccount(base44, context.user);
    const now = new Date().toISOString();
    let amount = 0;
    let detail = "";
    const patch = {};

    if (data.kind === "wheel") {
      const wait = cooldownLeft(account.last_spin, 24 * 60 * 60 * 1000);
      if (wait > 0) throw fail("The wheel is available again in 24 hours.");
      amount = pickWheelPrize(Math.random());
      detail = `Invite wheel prize $${amount}`;
      patch.last_spin = now;
    }

    if (data.kind === "salary") {
      const wait = cooldownLeft(account.last_salary, 7 * 24 * 60 * 60 * 1000);
      if (wait > 0) throw fail("Weekly salary was already claimed this week.");
      amount = weeklySalary(account.main_balance);
      if (amount <= 0) throw fail("Hold at least 500 USDT to qualify for the weekly salary.");
      detail = `Weekly salary $${amount}`;
      patch.last_salary = now;
    }

    if (data.kind === "signal") {
      const wait = cooldownLeft(account.last_signal, 60 * 60 * 1000);
      if (wait > 0) throw fail("The next signal unlocks in about an hour.");
      amount = signalReward(account.main_balance);
      if (amount <= 0) throw fail("Add funds to your balance to receive signals.");
      detail = `Signal · 1.5% of balance · ${now.slice(11, 16)} UTC`;
      patch.last_signal = now;
      patch.signals_used = (account.signals_used ?? 0) + 1;
    }

    if (data.kind === "level") {
      const tier = REFERRAL_LEVELS.find((row) => row.level === data.level);
      if (!tier) throw fail("Unknown referral level.");
      if ((account.levels_claimed ?? []).includes(tier.level)) {
        throw fail("That level bonus was already claimed.");
      }
      amount = tier.bonus;
      detail = `Level ${tier.level} bonus`;
      patch.levels_claimed = [...(account.levels_claimed ?? []), tier.level];
    }

    const updated = await base44.entities.Account.update(account.id, {
      ...patch,
      main_balance: money(account.main_balance + amount),
    });
    await base44.entities.Transaction.create({
      user_id: context.user.id,
      kind: data.kind === "signal" ? "signal" : "bonus",
      amount,
      detail,
      status: "completed",
    });
    return { amount, detail, account: updated };
  });

export const getDepositQueue = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const base44 = context.getBase44().asServiceRole;
    const [deposits, withdrawals] = await Promise.all([
      base44.entities.DepositRequest.filter({}, { sort: "-created_date", limit: 60 }),
      base44.entities.Transaction.filter({ kind: "withdrawal", status: "pending" }, { sort: "-created_date", limit: 60 }),
    ]);
    return { deposits: deposits.items ?? [], withdrawals: withdrawals.items ?? [] };
  });

/** Every registered account with its balance and referral count, for the admin console. */
export const getAdminAccounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const base44 = context.getBase44().asServiceRole;
    const accounts = await base44.entities.Account.list("-created_date", 300);
    const invites = {};
    accounts.forEach((row) => {
      if (row.referred_by) invites[row.referred_by] = (invites[row.referred_by] ?? 0) + 1;
    });
    return accounts.map((row) => ({
      id: row.id,
      email: row.email ?? "",
      full_name: row.full_name ?? "",
      phone: row.phone ?? "",
      main_balance: money(row.main_balance ?? 0),
      referral_code: row.referral_code ?? "",
      referred_by: row.referred_by ?? "",
      invited: invites[row.referral_code] ?? 0,
      created_date: row.created_date,
    }));
  });

export const decideDeposit = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), approve: z.boolean(), note: z.string().trim().max(200).optional() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const base44 = context.getBase44().asServiceRole;
    const deposit = await base44.entities.DepositRequest.get(data.id);
    if (deposit.status !== "pending") throw fail("This deposit was already reviewed.");

    if (data.approve) {
      const account =
        (await findAccount(base44, deposit.user_id)) ??
        (await base44.entities.Account.create({
          user_id: deposit.user_id,
          email: deposit.user_email ?? "",
          main_balance: 0,
          signal_balance: 0,
          btc_balance: 0,
          holdings: {},
          referral_code: newReferralCode(),
          signals_used: 0,
          levels_claimed: [],
        }));
      await base44.entities.Account.update(account.id, {
        main_balance: money(account.main_balance + deposit.amount),
      });
      if (deposit.transaction_id) {
        await base44.entities.Transaction.update(deposit.transaction_id, { status: "completed" }).catch(() => {});
      }
    } else if (deposit.transaction_id) {
      await base44.entities.Transaction.update(deposit.transaction_id, { status: "rejected" }).catch(() => {});
    }

    return base44.entities.DepositRequest.update(deposit.id, {
      status: data.approve ? "approved" : "rejected",
      note: data.note ?? "",
    });
  });

export const decideWithdrawal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), approve: z.boolean() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.user);
    const base44 = context.getBase44().asServiceRole;
    const transaction = await base44.entities.Transaction.get(data.id);
    if (transaction.status !== "pending") throw fail("This withdrawal was already reviewed.");

    if (!data.approve) {
      const account = await findAccount(base44, transaction.user_id);
      if (account) {
        await base44.entities.Account.update(account.id, {
          main_balance: money(account.main_balance + Math.abs(transaction.amount)),
        });
      }
    }
    return base44.entities.Transaction.update(transaction.id, {
      status: data.approve ? "completed" : "rejected",
    });
  });

/** Public check so the register form can reject a mistyped partner code before signing up. */
export const checkReferralCode = createServerFn({ method: "GET" })
  .validator(z.object({ code: z.string().trim().min(3).max(20) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const page = await base44.entities.Account.filter({ referral_code: data.code.toUpperCase() }, { limit: 1 });
    return (page.items ?? []).length > 0;
  });

/** Runs right after the email is confirmed: stores the profile and opens a zero balance account. */
export const completeSignup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      first_name: z.string().trim().min(1).max(60),
      last_name: z.string().trim().min(1).max(60),
      phone: z.string().trim().min(6).max(24),
      withdrawal_pin: z.string().regex(/^\d{6}$/),
      referral_code: z.string().trim().max(20).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44().asServiceRole;
    const user = context.user;
    const fullName = `${data.first_name} ${data.last_name}`.trim();
    await base44.entities.User.update(user.id, { full_name: fullName }).catch(() => {});
    const account = await ensureAccount(base44, user);

    const patch = {
      full_name: fullName,
      phone: data.phone,
      withdrawal_pin_hash: await hashPin(data.withdrawal_pin),
    };

    const code = (data.referral_code ?? "").toUpperCase();
    if (code && code !== account.referral_code) {
      const inviter = await base44.entities.Account.filter({ referral_code: code }, { limit: 1 });
      if ((inviter.items ?? []).length > 0) patch.referred_by = code;
    }

    const saved = await base44.entities.Account.update(account.id, patch);
    const { withdrawal_pin_hash: _pinHash, ...safeAccount } = saved;
    return safeAccount;
  });