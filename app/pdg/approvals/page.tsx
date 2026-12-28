import { getPdgCompanySettings } from "@/app/actions/pdg";
import ApprovalsClient from "./ApprovalsClient";
import { db } from "@/db";
import { approvalRequests, stations, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { safeJSON } from "@/lib/utils";

export default async function PdgApprovalsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "PDG" || !user.companyId) redirect("/login");

  // On récupère toutes les demandes pour le PDG (historique inclus)
  const [approvalsResults, settingsResponse] = await Promise.all([
    db
      .select({
        approval: approvalRequests,
        station: stations,
        requester: users,
      })
      .from(approvalRequests)
      .leftJoin(stations, eq(approvalRequests.stationId, stations.id))
      .leftJoin(users, eq(approvalRequests.requesterId, users.id))
      .where(eq(approvalRequests.companyId, user.companyId))
      .orderBy(desc(approvalRequests.createdAt)),
    getPdgCompanySettings(),
  ]);

  if (!settingsResponse.success) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-red-600">Erreur</h2>
        <p className="text-slate-500">{settingsResponse.error}</p>
      </div>
    );
  }

  const settings = settingsResponse.data;

  const approvals = safeJSON(approvalsResults.map(row => ({
    ...row.approval,
    createdAt: row.approval.createdAt.toISOString(),
    decidedAt: row.approval.decidedAt?.toISOString() || null,
    station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
    requester: row.requester ? { ...row.requester, createdAt: row.requester.createdAt.toISOString() } : null,
  })));

  return (
    <ApprovalsClient
      initialApprovals={approvals}
      expenseApprovalThreshold={settings.expenseApprovalThreshold}
      currency={settings.currency}
    />
  );
}
