import { getStationExpenses } from "@/app/actions/gerant";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import ExpensesClient from "@/components/gerant/ExpensesClient";

export default async function ExpensesPage({
  searchParams
}: {
  searchParams: {
    search?: string;
    category?: string;
    from?: string;
    to?: string;
  }
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) redirect("/login");
  const stationId = user.stationId;

  const expensesData = await getStationExpenses(
    stationId,
    searchParams.search,
    searchParams.category,
    searchParams.from,
    searchParams.to
  );

  return (
    <ExpensesClient
      initialExpenses={expensesData}
      stationId={stationId}
      userId={user.id}
      userName={user.name}
    />
  );
}
