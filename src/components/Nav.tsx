import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Nav() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return null;
  const { data: me } = await supabase.from("profiles").select("display_name,is_commissioner").eq("id", uid).single();

  const links = [
    { href: "/picks", label: "My picks" },
    { href: "/week", label: "This week" },
    { href: "/standings", label: "Standings" },
    { href: `/players/${uid}`, label: "My stats" },
  ];
  if (me?.is_commissioner) links.push({ href: "/admin", label: "Commissioner" });

  return (
    <header className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-700 text-white shadow">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/week" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span aria-hidden>🏈</span> Confidence Pool
        </Link>
        <nav className="flex flex-wrap gap-3 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded px-2 py-1 text-emerald-50 hover:bg-white/10">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-emerald-100">
          <Link href="/settings" className="hover:text-white">
            {me?.display_name ?? "Settings"}
          </Link>
          <form action="/auth/signout" method="post">
            <button className="hover:text-white">Sign out</button>
          </form>
        </div>
      </div>
    </header>
  );
}
