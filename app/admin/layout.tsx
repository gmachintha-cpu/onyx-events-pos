"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Footer from "@/components/Footer";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="min-h-screen flex flex-col safe-top safe-bottom">
      <header className="flex items-center justify-between px-4 py-3 border-b border-onyx-border">
        <div className="flex items-center gap-2.5">
          <div className="relative w-8 h-8 rounded-lg overflow-hidden ring-1 ring-onyx-border">
            <Image src="/icon-192.png" alt="Onyx" fill sizes="32px" />
          </div>
          <span className="font-display uppercase tracking-wide">Admin</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/pos" className="text-xs text-onyx-mute underline underline-offset-2">
            Open POS
          </Link>
          <button onClick={logout} className="text-xs text-onyx-red">
            Log out
          </button>
        </div>
      </header>

      <nav className="flex gap-1 px-3 py-2 border-b border-onyx-border overflow-x-auto no-scrollbar">
        {[
          { href: "/admin", label: "Events" },
          { href: "/admin/catalog", label: "Catalog" },
          { href: "/admin/settings", label: "Settings" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3 py-1.5 rounded-full text-sm shrink-0 ${
              isActive(item.href) ? "bg-onyx-red text-white" : "text-onyx-mute"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <main className="flex-1 px-4 py-4">{children}</main>
      <Footer />
    </div>
  );
}
