import { useEffect, useRef, useState } from "react";
import { availableWheelSpins, canSpin, SPIN_COOLDOWN_MS, wheelLandingRotation } from "./demo-rules";

/** `invites` is the real number of members who registered with this account's code. */
export function useBonusWheel(requestSpin, invites = 0) {
  const [lastSpin, setLastSpin] = useState(null);
  const [inviteSpins, setInviteSpins] = useState(0);
  const [grantedInvites, setGrantedInvites] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [prize, setPrize] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const lock = useRef(false);
  const timer = useRef(null);
  const credit = useRef(requestSpin);

  useEffect(() => { credit.current = requestSpin; }, [requestSpin]);

  // Every new invited member unlocks one spin, granted once per member.
  useEffect(() => {
    if (invites > grantedInvites) {
      setInviteSpins((count) => count + (invites - grantedInvites));
      setGrantedInvites(invites);
    }
  }, [invites, grantedInvites]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(tick);
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  // The server draws the prize and credits the balance; the wheel animates to that result.
  const spin = async () => {
    if (lock.current || availableWheelSpins(lastSpin, inviteSpins) === 0) return;
    lock.current = true;
    setSpinning(true);
    setPrize(null);
    const amount = await credit.current("wheel");
    if (!amount) {
      setSpinning(false);
      lock.current = false;
      return;
    }
    setRotation((value) => wheelLandingRotation(value, amount));
    timer.current = setTimeout(() => {
      setPrize(amount);
      setSpinning(false);
      setLastSpin(Date.now());
      setInviteSpins((count) => Math.max(0, count - 1));
      lock.current = false;
      timer.current = null;
    }, 4200);
  };

  return {
    spin, invites, inviteSpins, rotation, spinning, prize,
    available: availableWheelSpins(lastSpin, inviteSpins, now),
    dailyAvailable: canSpin(lastSpin, now),
    hoursLeft: lastSpin === null ? 0 : Math.max(0, Math.ceil((SPIN_COOLDOWN_MS - (now - lastSpin)) / 3600000)),
  };
}