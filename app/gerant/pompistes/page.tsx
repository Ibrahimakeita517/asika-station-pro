import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { cookies } from "next/headers";
import PompistesClient from "./PompistesClient";

export default async function PompistesPage() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("user_id")?.value;

  const manager = await db.query.users.findFirst({
    where: eq(users.id, userId || ""),
  });

  const stationId = manager?.stationId;
  const companyId = manager?.companyId;

  if (!stationId || !companyId) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200 m-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Station non assignée</h2>
        <p className="text-slate-500 mt-2">Vous n'avez pas de station assignée à votre compte.</p>
      </div>
    );
  }

  const pompistes = await db.query.users.findMany({
    where: and(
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
