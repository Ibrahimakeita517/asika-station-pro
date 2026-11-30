import { getCurrentUser } from "@/app/actions/auth";
import { getShiftHistory } from "@/app/actions/shift";
import HistoryList from "@/components/pompiste/HistoryList";
import { History } from "lucide-react";
import { redirect } from "next/navigation";

export default async function HistoryPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  const shifts = await getShiftHistory(user.id);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 px-2">
        <div className="flex items-center gap-3 self-center sm:self-auto">
          <div className="p-3 bg-blue-100 rounded-2xl text-blue-600 shadow-sm border border-blue-200">
            <History className="h-6 w-6" />
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Mon Historique</h1>
            <p className="text-slate-500 font-medium">Consultez vos services passés.</p>
          </div>
        </div>
      </div>

      <div className="px-2">
        <HistoryList shifts={shifts as any} />
      </div>
    </div>
  );
}
