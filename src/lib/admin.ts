/**
 * Emails that may sign in to the listings admin. A one-time code is sent only
 * to these addresses (see src/lib/auth.ts).
 */
export const ADMIN_EMAILS = ["revital.halevi@gmail.com", "rowan.kendal@gmail.com"];

/** Unlisted path of the listings admin page. */
export const ADMIN_PATH = "/ra-admin";

export const isAdminEmail = (email: string) => ADMIN_EMAILS.includes(email.trim().toLowerCase());
