import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, X, RefreshCw, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decideDeposit, decideWithdrawal, getDepositQueue } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import { money } from "./use-trading-demo";
import AdminAccounts from "./admin-accounts";

const when = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
      })
    : "—";

export default function AdminPage({ demo }) {
  const { user } = useAuth();
  const [queue, setQueue] = useState({ deposits: [], withdrawals: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchQueue = useServerFn(getDepositQueue);
  const reviewDeposit = useServerFn(decideDeposit);
  const reviewWithdrawal = useServerFn(decideWithdrawal);

  const load = useCallback(async () => {
    const data = await fetchQueue();
    setQueue({ deposits: data.deposits ?? [], withdrawals: data.withdrawals ?? [] });
  }, [fetchQueue]);

  const started = useRef(false);
  useEffect(() => {
    if (user?.role !== "admin") {
      setLoading(false);
      return;
    }
    if (started.current) return;
    started.current = true;
    load()
      .catch((loadError) => setError(loadError?.message ?? "Could not load the queue."))
      .finally(() => setLoading(false));
  }, [load, user?.role]);

  if (user?.role !== "admin") {
    return (
      <div className="standard-content">
        <p className="risk-note">
          <Info />
          This area is only available to platform admins.
        </p>
      </div>
    );
  }

  const act = async (kind, id, approve) => {
    setBusyId(id);
    setError("");
    try {
      if (kind === "deposit") await reviewDeposit({ data: { id, approve } });
      else await reviewWithdrawal({ data: { id, approve } });
      await load();
      await demo.refresh();
      demo.setNotice(approve ? "Request approved." : "Request rejected.");
    } catch (actionError) {
      setError(actionError?.message ?? "The request could not be updated.");
    } finally {
      setBusyId(null);
    }
  };

  const pending = queue.deposits.filter((row) => row.status === "pending");

  return (
    <div className="standard-content">
      <AdminAccounts />

      <div className="section-heading">
        <h2>Deposit &amp; payout queue</h2>
        <Button variant="ghost" size="icon" aria-label="Refresh queue" title="Refresh" onClick={() => load()}>
          <RefreshCw />
        </Button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <div className="empty-state"><RefreshCw /><span>Loading the queue…</span></div>}

      {!loading && (
        <>
          <span className="micro-note">{pending.length} deposits waiting · {queue.withdrawals.length} payouts waiting</span>

          {pending.map((row) => (
            <div className="admin-user" key={row.id}>
              <div className="section-heading">
                <div>
                  <h3>{row.user_email || "Account"}</h3>
                  <span className="micro-note">
                    {row.network_label} · {when(row.created_date)}
                  </span>
                </div>
                <strong className="text-primary">{money(row.amount)} USDT</strong>
              </div>
              {row.tx_hash && <p className="micro-note">Tx hash: {row.tx_hash}</p>}
              <div className="form-grid">
                <Button variant="gold" disabled={busyId === row.id} onClick={() => act("deposit", row.id, true)}>
                  <Check />
                  Credit balance
                </Button>
                <Button variant="terminal" disabled={busyId === row.id} onClick={() => act("deposit", row.id, false)}>
                  <X />
                  Reject
                </Button>
              </div>
            </div>
          ))}

          {queue.withdrawals.map((row) => (
            <div className="admin-user" key={row.id}>
              <div className="section-heading">
                <div>
                  <h3>{row.detail || "Withdrawal"}</h3>
                  <span className="micro-note">{row.network} · {when(row.created_date)}</span>
                </div>
                <strong className="text-primary">{money(Math.abs(row.amount))} USDT</strong>
              </div>
              <div className="form-grid">
                <Button variant="gold" disabled={busyId === row.id} onClick={() => act("withdrawal", row.id, true)}>
                  <Check />
                  Mark paid
                </Button>
                <Button variant="terminal" disabled={busyId === row.id} onClick={() => act("withdrawal", row.id, false)}>
                  <X />
                  Reject &amp; refund
                </Button>
              </div>
            </div>
          ))}

          {pending.length === 0 && queue.withdrawals.length === 0 && (
            <div className="empty-state">
              <ShieldCheck />
              <span>Nothing waiting for review.</span>
            </div>
          )}
        </>
      )}

      <p className="risk-note">
        <Info />
        Credit a deposit only after the transfer is visible on the network explorer.
      </p>
    </div>
  );
}