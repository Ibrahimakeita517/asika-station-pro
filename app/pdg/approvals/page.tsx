import { getPendingApprovals } from "@/app/actions/pdg";
import ApprovalsClient from "./ApprovalsClient";
import { db } from "@/db";
import { approvalRequests } from "@/db/schema";
import { desc } from "drizzle-orm";

export default async function PdgApprovalsPage() {
  // On récupère toutes les demandes pour le PDG (historique inclus)
  const approvals = await db.query.approvalRequests.findMany({
    with: {
      station: true,
      requester: true
    },
    orderBy: [desc(approvalRequests.createdAt)]
  });

  return <ApprovalsClient initialApprovals={approvals} />;
}
