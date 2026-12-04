import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import PompistesClient from "./PompistesClient";

export default async function PompistesPage() {
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.stationId || !manager.companyId) redirect("/login");
  const stationId = manager.stationId;
  const companyId = manager.companyId;

  const pompistes = await db.query.users.findMany({
    where: and(
      eq(users.companyId, companyId),
      eq(users.stationId, stationId),
      eq(users.role, "POMPISTE")
    ),
    orderBy: (users, { desc }) => [desc(users.createdAt)],
  });

  // Convert Date to string or number to be serializable if needed,
  // but Drizzle returns Date objects which are fine in Server Components
  // when passed to Client Components in Next.js 13+

  return (
    <PompistesClient
      initialPompistes={pompistes.map(p => ({
        ...p,
        createdAt: p.createdAt // Date objects are fine
      }))}
      stationId={stationId}
      companyId={companyId}
    />
  );
}
