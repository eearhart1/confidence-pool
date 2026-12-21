import { requireUser } from "@/lib/data";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { profile } = await requireUser();
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <SettingsForm id={profile.id} name={profile.display_name} reminders={profile.reminders_enabled} />
    </div>
  );
}
