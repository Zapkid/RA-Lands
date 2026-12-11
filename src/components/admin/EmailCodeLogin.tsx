"use client";

import { useActionState } from "react";
import { requestCode, verifyCode, type LoginState } from "@/app/ra-admin/actions";

const input = "w-full rounded-md border border-line bg-white px-4 py-3 text-center text-lg";
const button = "w-full rounded-md bg-olive px-6 py-3 font-bold text-white hover:bg-gold disabled:opacity-60";

/** Email + one-time code sign-in. Codes are only ever sent to the allowed admin emails. */
export function EmailCodeLogin() {
  const [asked, ask, asking] = useActionState<LoginState, FormData>(requestCode, { step: "email" });
  const [checked, check, checking] = useActionState<LoginState, FormData>(verifyCode, { step: "code" });
  // checked.step becomes "email" (with an error) when the code has expired.
  const expired = checked.step === "email" && Boolean(checked.error);
  const onCodeStep = asked.step === "code" && !expired;
  const error = onCodeStep ? checked.error : expired ? checked.error : asked.error;

  if (expired) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-3">
        <p role="alert" className="text-sm font-semibold text-red-700">{checked.error}</p>
        <button type="button" onClick={() => window.location.reload()} className={button}>Start again</button>
      </div>
    );
  }

  if (onCodeStep) {
    return (
      <form action={check} className="flex w-full max-w-sm flex-col gap-3">
        <p className="text-ink/85">
          If <strong>{asked.email}</strong> is an authorized address, we emailed it an 8-digit code.
        </p>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required autoFocus aria-label="8-digit code" placeholder="00000000" className={input} />
        {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
        <button disabled={checking} className={button}>{checking ? "Checking…" : "Sign in"}</button>
        <button type="button" onClick={() => window.location.reload()} className="text-sm font-bold text-gold-dark hover:underline">
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form action={ask} className="flex w-full max-w-sm flex-col gap-3">
      <input name="email" type="email" autoComplete="email" required autoFocus aria-label="Email address" placeholder="you@example.com" className={input} />
      {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
      <button disabled={asking} className={button}>{asking ? "Sending…" : "Email me a code"}</button>
    </form>
  );
}
