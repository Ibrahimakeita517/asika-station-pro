import { getPdgCompanySettings } from "@/app/actions/pdg";
import ApprovalsClient from "./ApprovalsClient";
import { db } from "@/db";
import { approvalRequests } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PdgApprovalsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "PDG" || !user.companyId) redirect("/login");

  // On récupère toutes les demandes pour le PDG (historique inclus)
  const [approvalsRaw, settings] = await Promise.all([
    db.query.approvalRequests.findMany({
      where: eq(approvalRequests.companyId, user.companyId),
      with: {
        station: true,
        requester: true
      },
      orderBy: [desc(approvalRequests.createdAt)]
    }),
    getPdgCompanySettings(),
  ]);

  const approvals = approvalsRaw.map(app => ({
    ...app,
    createdAt: app.createdAt.toISOString(),
    decidedAt: app.decidedAt?.toISOString() || null,
    station: app.station ? { ...app.station, createdAt: app.station.createdAt.toISOString() } : null,
    requester: app.requester ? { ...app.requester, createdAt: app.requester.createdAt.toISOString() } : null,
  }));

  return (
    <ApprovalsClient
      initialApprovals={approvals}
      expenseApprovalThreshold={settings.expenseApprovalThreshold}
      currency={settings.currency}
    />
  );
}
