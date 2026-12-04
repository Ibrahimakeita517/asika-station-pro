import { redirect } from "next/navigation";
import { getControllerAccountSummary } from "@/app/actions/users";
import ControllerUsersManager from "@/components/controleur/ControllerUsersManager";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ControllerUsersPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "CONTROLEUR") redirect("/login");

  const result = await getControllerAccountSummary();
  if (!result.success) {
    return <p className="rounded-2xl bg-rose-50 p-5 font-bold text-rose-700">{result.error}</p>;
  }

  return (
    <ControllerUsersManager
      plan={result.plan ? { name: result.plan.name, maxUsers: result.plan.maxUsers, maxStations: result.plan.maxStations } : null}
      usedUsers={result.usedUsers}
      stations={result.stations}
      users={result.users}
    />
  );
}
