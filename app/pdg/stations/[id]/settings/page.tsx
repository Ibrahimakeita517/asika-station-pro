import { getStationDetailsForPdg } from "@/app/actions/pdg";
import { notFound, redirect } from "next/navigation";
import StationSettingsClient from "./StationSettingsClient";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StationSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== 'PDG') {
    redirect('/login');
  }

  const { id } = await params;
  const data = await getStationDetailsForPdg(id);

  if (!data) {
    notFound();
  }

  return <StationSettingsClient station={data.station} />;
}
