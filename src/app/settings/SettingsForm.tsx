"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsForm({ id, name, reminders }: { id: string; name: string; reminders: boolean }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(name);
  const [remind, setRemind] = useState(reminders);
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim(), reminders_enabled: remind })
      .eq("id", id);
    setMsg(error ? error.message : "Saved.");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card space-y-4">
      <div>
        <label className="label" htmlFor="name">Name shown to other players</label>
        <input id="name" className="input" maxLength={40} required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
        Email me 2 hours before kickoff if I haven&apos;t picked a game
      </label>
      <div className="flex items-center gap-3">
        <button className="btn">Save</button>
        {msg && <span className="text-sm text-gray-600">{msg}</span>}
      </div>
    </form>
  );
}
