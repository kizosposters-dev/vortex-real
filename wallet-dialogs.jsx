import { CheckCircle2, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { money } from "./use-trading-demo";
import { swapToBitcoin, DEPOSIT_NETWORKS, MIN_DEPOSIT } from "./demo-rules";

export function SignalReceiptDialog({ item, onClose, onViewHistory }) {
  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="financial-dialog">
        {item && (
          <>
            <DialogTitle className="financial-dialog-title">
              <CheckCircle2 className="text-positive" />
              Signal registered
            </DialogTitle>
            <DialogDescription>{item.timestamp} · Signal credit</DialogDescription>
            <div className="receipt-details">
              {[
                ["Signal code", item.code],
                ["Schedule day", item.day],
                ["Direction", item.direction],
                ["Previous balance", `${money(item.prevBalance)} USDT`],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
              <div>
                <span>Signal reward</span>
                <strong className="text-positive">+{item.reward.toFixed(2)} USDT</strong>
              </div>
            </div>
            <div className="receipt-total">
              <span>NEW BALANCE</span>
              <strong>
                {money(item.newBalance)} <small>USDT</small>
              </strong>
            </div>
            <div className="form-grid">
              <Button variant="terminal" size="lg" onClick={onViewHistory}>View history</Button>
              <Button variant="gold" size="lg" onClick={onClose}>Done</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WalletDialog({ demo }) {
  const {
    walletModal, setWalletModal, modalAmount, setModalAmount, withdrawAddress, setWithdrawAddress,
    withdrawPin, setWithdrawPin,
    transferDirection, setTransferDirection, walletError, setWalletError, copiedKey, handleCopy,
    handleWalletAction, btcPrice, mainBalance, signalBalance,
    depositNetwork, setDepositNetwork, activeDepositNetwork, walletBusy,
  } = demo;

  const title =
    walletModal === "deposit" ? "Add funds · USDT"
      : walletModal === "swap" ? "Convert USDT to BTC"
        : `${walletModal ?? ""} USDT`;

  return (
    <Dialog open={Boolean(walletModal)} onOpenChange={(open) => { if (!open) setWalletModal(null); }}>
      <DialogContent className="financial-dialog">
        <DialogTitle className="financial-dialog-title capitalize">{title}</DialogTitle>
        <DialogDescription>
          {walletModal === "deposit"
            ? "Send USDT to the address below, then submit the request"
            : walletModal === "withdraw"
              ? "Payouts are reviewed and sent by our desk"
              : walletModal === "swap"
                ? "Converts at the live BTC price"
                : "Moves funds between your funding and signal accounts"}
        </DialogDescription>

        {walletModal === "deposit" && (
          <>
            <div className="compact-tabs">
              {DEPOSIT_NETWORKS.map((net) => (
                <Button
                  key={net.id}
                  variant="source"
                  size="source"
                  className={depositNetwork === net.id ? "compact-tab active" : "compact-tab"}
                  onClick={() => setDepositNetwork(net.id)}
                >
                  {net.short}
                </Button>
              ))}
            </div>
            <div className="deposit-details">
              <ShieldCheck />
              <span>{activeDepositNetwork.label} · USDT only</span>
              <code>{activeDepositNetwork.address}</code>
              <div className="deposit-actions">
                <Button variant="terminal" size="sm" onClick={() => handleCopy(activeDepositNetwork.address, "deposit")}>
                  <Copy />
                  {copiedKey === "deposit" ? "Copied" : "Copy address"}
                </Button>
                <Button
                  variant="gold"
                  size="sm"
                  onClick={() => window.open(activeDepositNetwork.explorer, "_blank", "noopener,noreferrer")}
                >
                  <ExternalLink />
                  Add funds · {activeDepositNetwork.short}
                </Button>
              </div>
              <small className="micro-note">
                Minimum deposit ${MIN_DEPOSIT}. Send USDT on {activeDepositNetwork.short} only; other networks
                are not credited.
              </small>
            </div>
          </>
        )}

        {walletModal === "withdraw" && (
          <>
            <label className="field-label">
              Recipient address (TRC20)
              <input
                aria-label="Recipient address"
                value={withdrawAddress}
                onChange={(e) => setWithdrawAddress(e.target.value)}
                placeholder="T..."
              />
            </label>
            <label className="field-label">
              6-digit withdrawal code
              <input
                aria-label="6-digit withdrawal code"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={withdrawPin}
                onChange={(e) => {
                  setWithdrawPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setWalletError("");
                }}
                placeholder="000000"
              />
            </label>
          </>
        )}

        {walletModal === "transfer" && (
          <label className="field-label">
            Transfer direction
            <select
              aria-label="Transfer direction"
              value={transferDirection}
              onChange={(e) => setTransferDirection(e.target.value === "to-funding" ? "to-funding" : "to-signal")}
            >
              <option value="to-signal">Funding → Signal account</option>
              <option value="to-funding">Signal → Funding account</option>
            </select>
          </label>
        )}

        {walletModal === "swap" && <div className="conversion-rate">1 BTC = {money(btcPrice)} USDT</div>}

        <label className="field-label">
          {walletModal === "deposit" ? `Deposit amount (USDT · min $${MIN_DEPOSIT})` : "Amount (USDT)"}
          <input
            aria-label={walletModal === "deposit" ? "Deposit amount (USDT)" : "Amount (USDT)"}
            type="number"
            value={modalAmount}
            onChange={(e) => {
              setModalAmount(e.target.value);
              setWalletError("");
            }}
            min={walletModal === "deposit" ? MIN_DEPOSIT : 0}
            step="0.01"
          />
        </label>

        <div className="amount-presets">
          {["50", "200", "400", "1000"].map((preset) => (
            <Button
              key={preset}
              variant="terminal"
              size="sm"
              onClick={() => {
                setModalAmount(preset);
                setWalletError("");
              }}
            >
              ${preset}
            </Button>
          ))}
        </div>

        {walletModal !== "deposit" && (
          <div className="ticket-detail">
            <span>Available</span>
            <strong>
              {money(walletModal === "transfer" && transferDirection === "to-funding" ? signalBalance : mainBalance)} USDT
            </strong>
          </div>
        )}

        {walletModal === "swap" && (
          <div className="ticket-detail">
            <span>Estimated receive</span>
            <strong>{swapToBitcoin(Number(modalAmount) || 0, btcPrice).toFixed(6)} BTC</strong>
          </div>
        )}

        {walletError && <p className="form-error" role="alert">{walletError}</p>}

        <Button variant="gold" size="lg" className="w-full capitalize" onClick={handleWalletAction} disabled={walletBusy}>
          {walletBusy
            ? "Submitting…"
            : walletModal === "deposit"
              ? "Submit deposit request"
              : walletModal === "swap"
                ? "Confirm conversion"
                : `Confirm ${walletModal}`}
        </Button>
        <p className="micro-note">
          {walletModal === "deposit"
            ? `Minimum deposit $${MIN_DEPOSIT}. Your balance is credited once the transfer is confirmed.`
            : walletModal === "withdraw"
              ? "Your balance is held until the payout is approved."
              : "Balances update immediately."}
        </p>
      </DialogContent>
    </Dialog>
  );
}