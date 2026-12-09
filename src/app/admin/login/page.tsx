import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/login-form";
import { isAdmin, USING_DEFAULT_PASSWORD } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Keeper's Desk — Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#120b09] px-5 py-16">
      <div className="grain absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="text-center">
          <p className="eyebrow">Private rooms</p>
          <h1 className="mt-4 font-display text-3xl tracking-[0.14em] text-parchment sm:text-4xl">
            THE KEEPER&apos;S DESK
          </h1>
          <p className="mt-3 font-diary text-[0.95rem] italic text-parchment/50">
            Only the keeper may write in this diary.
          </p>
        </div>

        <div className="paper corner-ornament relative mt-8 p-7">
          <div className="relative z-10">
            <LoginForm />
          </div>
        </div>

        {USING_DEFAULT_PASSWORD && (
          <div className="mt-6 border border-[#B58A43]/40 bg-[#1f1410] p-4">
            <p className="font-display text-[0.5rem] uppercase tracking-[0.2em] text-gold/80">
              Before you share this link
            </p>
            <p className="mt-2 font-body text-[0.9rem] leading-relaxed text-parchment/65">
              No <code className="text-gold-light">ADMIN_PASSWORD</code> is set, so the default
              keeper password <strong className="text-parchment">shivaji1674</strong> is in use. Set{" "}
              <code className="text-gold-light">ADMIN_PASSWORD</code> and{" "}
              <code className="text-gold-light">AUTH_SECRET</code> in your environment (or in{" "}
              <code className="text-gold-light">.env.local</code>) before putting the site online.
            </p>
          </div>
        )}

        <p className="mt-8 text-center font-diary text-[0.8rem] italic text-parchment/35">
          Visitors never see this page. The archive is read-only for everyone else.
        </p>
      </div>
    </div>
  );
}
