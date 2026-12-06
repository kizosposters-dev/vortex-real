export const SIGNAL_RATE = 0.015;
export const SIGNAL_HOURS = [13, 16, 19, 21];

export function signalReward(balance) {
  return Number((Math.max(0, balance) * SIGNAL_RATE).toFixed(2));
}

/** Signals posted so far today (local time), as stable slot ids. */
export function postedSignalSlots(now) {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return SIGNAL_HOURS.filter((h) => now.getHours() >= h).map((h) => ({ id: `${day}-${h}`, hour: h }));
}

export function nextSignalHour(now) {
  return SIGNAL_HOURS.find((h) => now.getHours() < h) ?? SIGNAL_HOURS[0];
}

/** Simple (non-compounding) earnings from all daily signals. */
export function projectedSignalEarnings(balance, days) {
  return Number((balance * SIGNAL_RATE * SIGNAL_HOURS.length * days).toFixed(2));
}

export const EARNING_PERIODS = [
  { label: "1 day", days: 1 },
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "1 year", days: 365 },
];

export const TEAM_RATES = { 1: 0.25, 2: 0.1, 3: 0.05 };

export function teamCommission(team, deposit) {
  return Number((deposit * TEAM_RATES[team]).toFixed(2));
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 8-character code that always mixes letters and digits. */
export function generateReferralCode(random = Math.random) {
  for (;;) {
    let code = "";
    for (let i = 0; i < 8; i++) code += CODE_CHARS[Math.floor(random() * CODE_CHARS.length)];
    if (/[A-Z]/.test(code) && /\d/.test(code)) return code;
  }
}

export function validSignalCode(code) {
  return /^[A-Z0-9]{8}$/.test(code.trim().toUpperCase());
}

export const MIN_DEPOSIT = 50;

const DEPOSIT_TRC20_ADDRESS = "TXj4m5xrhPNKJr96dGH1hGetgtTsB9EFvu";
const DEPOSIT_BEP20_ADDRESS = "0x428D6a8c9cc5592D7C1FE522C29784E8156E0f02";

export const DEPOSIT_NETWORKS = [
  {
    id: "trc20",
    short: "TRC-20",
    label: "TRON (TRC-20)",
    address: DEPOSIT_TRC20_ADDRESS,
    explorer: `https://tronscan.org/#/address/${DEPOSIT_TRC20_ADDRESS}`,
  },
  {
    id: "bep20",
    short: "BEP-20",
    label: "BNB Smart Chain (BEP-20)",
    address: DEPOSIT_BEP20_ADDRESS,
    explorer: `https://bscscan.com/address/${DEPOSIT_BEP20_ADDRESS}`,
  },
];

export function walletAmountError(action, amount, balance) {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an amount greater than zero.";
  if (action === "deposit" && amount < MIN_DEPOSIT) return `Minimum deposit is $${MIN_DEPOSIT}.`;
  if (action !== "deposit" && amount > balance) return "Insufficient available USDT balance.";
  return "";
}

export function swapToBitcoin(amount, price) {
  return amount / price;
}

export function tradeAmountError(amount, balance) {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter a valid order amount.";
  if (amount > balance) return "Insufficient available USDT balance.";
  return "";
}

export const WHEEL_PRIZES = [5, 10, 20, 50, 100, 250, 500, 1000];

// Small prizes dominate; the $1000 prize remains possible, but very rare.
export const WHEEL_WEIGHTS = {
  5: 60, 10: 12, 20: 20, 50: 7, 100: 0.6, 250: 0.25, 500: 0.1, 1000: 0.05,
};

export function pickWheelPrize(random) {
  const total = WHEEL_PRIZES.reduce((sum, p) => sum + (WHEEL_WEIGHTS[p] ?? 0), 0);
  let cursor = Math.min(Math.max(random, 0), 0.999999) * total;
  for (const prize of WHEEL_PRIZES) {
    cursor -= WHEEL_WEIGHTS[prize] ?? 0;
    if (cursor < 0) return prize;
  }
  return 5;
}

export const SPIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function canSpin(lastSpin, now) {
  return lastSpin === null || now - lastSpin >= SPIN_COOLDOWN_MS;
}

export function availableWheelSpins(lastSpin, inviteSpins) {
  return Math.max(0, inviteSpins);
}

export function wheelLandingRotation(rotation, prize) {
  const index = WHEEL_PRIZES.findIndex((value) => value === prize);
  const target = 360 - ((Math.max(0, index) + 0.5) * 360 / WHEEL_PRIZES.length);
  return rotation - (rotation % 360) + 360 * 6 + target;
}

export function weeklySalary(balance) {
  if (balance >= 1000) return 250;
  if (balance >= 500) return 100;
  return 0;
}

export const REFERRAL_RATE = TEAM_RATES[1];

export function referralCommission(amount) {
  return Number((amount * REFERRAL_RATE).toFixed(2));
}

export const REFERRAL_LEVELS = [
  { level: 1, invites: 5, bonus: 200 },
  { level: 2, invites: 15, bonus: 500 },
  { level: 3, invites: 30, bonus: 750 },
  { level: 4, invites: 50, bonus: 1000 },
  { level: 5, invites: 100, bonus: 2000 },
];

export function referralLevel(invites) {
  let reached = 0;
  for (const tier of REFERRAL_LEVELS) if (invites >= tier.invites) reached = tier.level;
  return reached;
}

export const WITHDRAW_FEE = 0;