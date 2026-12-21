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
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/week" className="font-bold text-emerald-800">
          Confidence Pool
        </Link>
        <nav className="flex flex-wrap gap-3 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-gray-700 hover:text-emerald-700">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-gray-500">
          <Link href="/settings" className="hover:text-emerald-700">
            {me?.display_name ?? "Settings"}
          </Link>
          <form action="/auth/signout" method="post">
            <button className="hover:text-emerald-700">Sign out</button>
          </form>
        </div>
      </div>
    </header>
  );
}
