import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { History, Search, Filter, Info, AlertTriangle, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AuditLogsPage() {
  // Mock data for audit logs
  const logs = [
    { id: 1, action: "CONSULTATION_VENTES", user: "Ali Contrôleur", station: "Station A", time: "Il y a 5 min", type: "INFO" },
    { id: 2, action: "CREATION_ANOMALIE", user: "Ali Contrôleur", station: "Station B", time: "Il y a 15 min", type: "WARNING" },
    { id: 3, action: "ENVOI_EXPLICATION", user: "Ali Contrôleur", station: "Station A", time: "Il y a 1h", type: "INFO" },
    { id: 4, action: "RESOLUTION_ANOMALIE", user: "System", station: "Station C", time: "Il y a 2h", type: "SUCCESS" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Journal d'Audit</h1>
          <p className="text-muted-foreground">Historique des actions de contrôle et de surveillance</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Flux d'activités en temps réel</CardTitle>
          <History className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                <div className={`p-2 rounded-full ${
                  log.type === 'WARNING' ? 'bg-amber-100 text-amber-600' :
                  log.type === 'SUCCESS' ? 'bg-green-100 text-green-600' :
                  'bg-blue-100 text-blue-600'
                }`}>
                  {log.type === 'WARNING' ? <AlertTriangle className="h-4 w-4" /> :
                   log.type === 'SUCCESS' ? <ShieldCheck className="h-4 w-4" /> :
                   <Info className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold">{log.action}</p>
                  <p className="text-xs text-muted-foreground">Par {log.user} sur {log.station}</p>
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">
                  {log.time}
                </div>
              </div>
            ))}
          </div>

          <Button variant="ghost" className="w-full mt-4 text-xs">
            Charger plus d'activités...
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
