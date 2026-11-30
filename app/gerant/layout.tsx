import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import ManagerLayoutClient from "@/components/layout/ManagerLayoutClient";
import { db } from "@/db";

export default async function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT') {
    redirect('/login');
  }

  // Enrichissement avec les données de la station pour le Header
  const station = user.stationId ? await db.query.stations.findFirst({
    where: (stations, { eq }) => eq(stations.id, user.stationId)
  }) : null;

  const userWithStation = { ...user, station };

  return (
    <ManagerLayoutClient user={userWithStation}>
      {children}
    </ManagerLayoutClient>
  );
}
