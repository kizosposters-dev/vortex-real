import { ShieldCheck, Sparkles, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

const ITEMS = [
  {
    Icon: ShieldCheck,
    title: "Your account is ready",
    text: "Balances, deposits, transfers and orders are recorded on your Vortex account.",
  },
  {
    Icon: Sparkles,
    title: "Signal schedule",
    text: "Signals post at 13:00, 16:00, 19:00 and 21:00. Fund your signal account to receive credits.",
  },
  {
    Icon: Info,
    title: "Market data notice",
    text: "Crypto prices stream from the Binance spot market. Gold is indicative.",
  },
];

export default function NotificationsPage({ demo }) {
  const { notificationsRead, setNotificationsRead, setNotice } = demo;

  return (
    <div className="standard-content">
      <div className="section-heading">
        <h1>Activity center</h1>
        <Button
          variant="source"
          size="source"
          className="text-primary"
          onClick={() => {
            setNotificationsRead(true);
            setNotice("All notifications marked as read.");
          }}
        >
          Mark all read
        </Button>
      </div>
      {ITEMS.map(({ Icon, title, text }) => (
        <div className="notification-row" key={title}>
          <span className="activity-icon">
            <Icon />
          </span>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
            <small>{notificationsRead ? "Read" : "Unread"} · Account update</small>
          </div>
        </div>
      ))}
    </div>
  );
}