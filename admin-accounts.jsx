import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAdminAccounts } from "@/lib/server-fns";
import { money } from "./use-trading-demo";

const joined = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : "—";

/** Registered accounts: contact, balance and referral standing. Passwords are never readable. */
export default function AdminAccounts() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fetchAccounts = useServerFn(getAdminAccounts);
  const started = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setRows(await fetchAccounts());
    setLoading(false);
  }, [fetchAccounts]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load().catch((loadError) => {
      setError(loadError?.message ?? "Could not load the accounts.");
      setLoading(false);
    });
  }, [load]);

  return (
    <section className="admin-accounts">
      <div className="section-heading">
        <h2>
          <Users /> Registered accounts · {rows.length}
        </h2>
        <Button variant="ghost" size="icon" aria-label="Refresh accounts" title="Refresh" onClick={() => load()}>
          <RefreshCw />
        </Button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <div className="empty-state"><RefreshCw /><span>Loading accounts…</span></div>}

      {!loading && rows.length === 0 && (
        <div className="empty-state"><Users /><span>No accounts have registered yet.</span></div>
      )}

      {!loading &&
        rows.map((row) => (
          <div className="admin-account-row" key={row.id}>
            <div className="asset-name">
              <strong>{row.full_name || row.email || "Account"}</strong>
              <small>{row.email || "no email"} · {row.phone || "no phone"}</small>
            </div>
            <div className="admin-account-meta">
              <strong className="text-primary">{money(row.main_balance)} USDT</strong>
              <small>
                {row.referral_code || "—"} · {row.invited} invited
                {row.referred_by ? ` · via ${row.referred_by}` : ""}
              </small>
              <small>Joined {joined(row.created_date)}</small>
            </div>
          </div>
        ))}
    </section>
  );
}