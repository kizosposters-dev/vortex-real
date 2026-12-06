import { Lock, ShieldCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { getAppParams } from "@/lib/app-params";
import { safeReturnTo } from "@/lib/authReturnTo";
import { checkReferralCode, completeSignup } from "@/lib/server-fns";

// On a private app a new address becomes an access request: the proven code confirms it for the owner.
async function submitAccessRequest(confirmationToken) {
  const { appId } = getAppParams();
  if (!/^[a-f0-9]{24}$/i.test(appId)) throw new Error("Invalid app ID");
  const response = await fetch(`/api/apps/${appId}/access-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation_token: confirmationToken }),
  });
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}));
    throw new Error(detail || "Could not send your access request. Please try again.");
  }
}

const isAlreadyVerified = (err) => err?.status === 400 && /already verified/i.test(err?.message ?? "");

const shell = {
  pageClassName: "auth-gold-page",
  cardClassName: "auth-gold-card",
  iconClassName: "auth-gold-icon",
};

/**
 * The /register page: profile form → register → OTP → verifyOtp → setToken.
 * Registration alone does not sign the user in (the account is unverified), so the
 * code step is never skipped and loginViaEmailPassword is never called right after register.
 */
export function RegisterPage() {
  const returnTo = safeReturnTo();
  const finishSignup = useServerFn(completeSignup);
  const validateReferral = useServerFn(checkReferralCode);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [referral, setReferral] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  // Kept once the code is spent, so a failed submit retries only the submit.
  const [confirmationToken, setConfirmationToken] = useState(null);

  async function register(e) {
    e.preventDefault();
    setError("");
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter your first and last name.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 9) {
      setError("Enter a valid phone number.");
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      setError("Your withdrawal code must be exactly 6 digits.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const code = referral.trim().toUpperCase();
      if (code) {
        const known = await validateReferral({ data: { code } });
        if (!known) {
          setError("That referral code does not exist.");
          setBusy(false);
          return;
        }
      }
      await base44.auth.register({ email, password });
      setStep("otp");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (confirmationToken) {
        await submitAccessRequest(confirmationToken);
        setStep("access_requested");
        setBusy(false);
        return;
      }
      const result = await base44.auth.verifyOtp({ email, otpCode });
      if (result?.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (result?.pending_approval) {
        setConfirmationToken(result.confirmation_token);
        await submitAccessRequest(result.confirmation_token);
        setStep("access_requested");
        setBusy(false);
        return;
      }
      if (result?.access_token) {
        base44.auth.setToken(result.access_token);
        try {
          await finishSignup({
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              phone: phone.trim(),
              withdrawal_pin: pin,
              referral_code: referral.trim().toUpperCase() || undefined,
            },
          });
        } catch {
          // The account exists; the profile can still be filled in from the workspace.
        }
      }
      window.location.href = returnTo;
    } catch (err) {
      // Verified server-side but the answer never arrived: the code is spent and
      // there is no token, so the only way forward is a normal sign-in.
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(err.message || "Invalid verification code");
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setConfirmationToken(null);
    try {
      await base44.auth.resendOtp(email);
      toast("Code sent", { description: "Check your inbox and the spam folder for the new code." });
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(err.message || "Failed to resend code");
    }
  }

  // The account is verified; the second sign-in step replaces the whole page and finishes signing in.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  if (step === "access_requested") {
    return (
      <AuthLayout icon={UserPlus} title="Access requested" subtitle={`We'll email ${email} when the app owner approves it.`} {...shell}>
        <AuthLink to="/login" returnTo={returnTo} className="block text-center text-sm font-medium text-primary hover:underline">
          Back to sign in
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "already_verified") {
    return (
      <AuthLayout icon={UserPlus} title="Create your account" subtitle="Sign up to get started" {...shell}>
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{email}</span> is already verified. Sign in to continue.
        </p>
        <AuthLink to="/login" returnTo={returnTo} className="gold-control inline-flex h-12 w-full items-center justify-center rounded-xl text-sm font-semibold text-primary-foreground">
          Sign in
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={ShieldCheck} title="Verify your email" subtitle="One last step to open your account" {...shell}>
        <form onSubmit={verify}>
          <p className="mb-4 text-sm text-muted-foreground">
            We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
          </p>
          <AuthError>{error}</AuthError>
          <div className="mb-6 flex justify-center">
            <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton variant="gold" busy={busy} busyLabel="Verifying..." disabled={busy || otpCode.length < 6}>
            Verify
          </SubmitButton>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Didn't receive the code?{" "}
            <button type="button" onClick={resend} className="font-medium text-primary hover:underline">
              Resend
            </button>
          </p>
          <p className="auth-note mt-4">
            <ShieldCheck />
            <span>The code is valid for 10 minutes. If it is not in your inbox, look in the spam folder or resend it.</span>
          </p>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="Create your account" subtitle="Your trading desk, ready in a minute" {...shell}>
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-3">
        <div className="auth-pair">
          <label className="auth-field" htmlFor="register-first">
            <span>First name</span>
            <input id="register-first" autoComplete="given-name" placeholder="Nika" value={firstName} onChange={(e) => setFirstName(e.target.value)} disabled={busy} required />
          </label>
          <label className="auth-field" htmlFor="register-last">
            <span>Last name</span>
            <input id="register-last" autoComplete="family-name" placeholder="Beridze" value={lastName} onChange={(e) => setLastName(e.target.value)} disabled={busy} required />
          </label>
        </div>

        <label className="auth-field" htmlFor="register-phone">
          <span>Phone number</span>
          <input id="register-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+995 555 12 34 56" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} required />
        </label>

        <label className="auth-field" htmlFor="register-email">
          <span>Email</span>
          <input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} required />
        </label>

        <div className="auth-pair">
          <label className="auth-field" htmlFor="register-password">
            <span>Password</span>
            <input id="register-password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} required />
          </label>
          <label className="auth-field" htmlFor="register-confirm">
            <span>Repeat password</span>
            <input id="register-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={busy} required />
          </label>
        </div>

        <label className="auth-field" htmlFor="register-pin">
          <span>Withdrawal code</span>
          <input
            id="register-pin"
            className="auth-pin"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder="000000"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            disabled={busy}
            required
          />
          <small>6 digits, asked every time you withdraw USDT.</small>
        </label>

        <label className="auth-field" htmlFor="register-referral">
          <span>
            Referral code <em>optional</em>
          </span>
          <input
            id="register-referral"
            autoComplete="off"
            placeholder="Enter a partner code"
            value={referral}
            onChange={(e) => setReferral(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12))}
            disabled={busy}
          />
        </label>

        <SubmitButton variant="gold" busy={busy} busyLabel="Creating account..." className="!mt-5 w-full">
          Create account
        </SubmitButton>
        <p className="auth-note">
          <Lock />
          <span>Your balance starts at 0.00 USDT and only changes with your own deposits and trades.</span>
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          Log in
        </AuthLink>
      </p>
    </AuthLayout>
  );
}