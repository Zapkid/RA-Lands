import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { ParcelAdmin } from "@/components/admin/ParcelAdmin";
import { EmailCodeLogin } from "@/components/admin/EmailCodeLogin";
import { getAdminEmail, isAuthConfigured } from "@/lib/auth";
import { isStorageWritable, listParcels } from "@/lib/store";

export const metadata: Metadata = {
  title: "Listings Admin",
  robots: { index: false, follow: false },
};

// Always rendered per request: it reads the signed-in session.
export const dynamic = "force-dynamic";

const shell = "flex min-h-screen flex-col items-center justify-center gap-6 bg-sage-pale px-6 text-center";

export default async function AdminPage() {
  const email = await getAdminEmail();

  if (!email) {
    return (
      <div className={shell}>
        <Logo className="w-[200px]" />
        <h1 className="text-3xl">Listings Admin</h1>
        {isAuthConfigured() ? (
          <>
            <p className="max-w-sm text-ink/85">Enter your email and we&apos;ll send you a sign-in code.</p>
            <EmailCodeLogin />
          </>
        ) : (
          <p className="max-w-lg text-ink/85">
            Login is not set up yet. Add <code>ADMIN_SESSION_SECRET</code> (and the SMTP2GO variables) in the Vercel
            project settings, then redeploy. The README has the steps.
          </p>
        )}
      </div>
    );
  }

  return <ParcelAdmin initialParcels={await listParcels()} email={email} canSave={isStorageWritable()} />;
}
