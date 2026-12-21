/**
 * Service de génération de PDF pour les rapports d'audit
 * Actuellement configuré pour simuler la génération et retourner une URL de téléchargement
 */

export interface AuditReportData {
  title: string;
  stationName: string;
  controllerName: string;
  date: string;
  sections: {
    title: string;
    status: "OK" | "WARNING" | "CRITICAL";
    observations: string[];
  }[];
  summary: string;
}

export interface ComparisonData {
  stations: {
    id: string;
    name: string;
    location: string | null;
    theoreticalCA: number;
    litersSold: number;
    expenses: number;
    margin: number;
    stockLevel: number;
    gap: number;
    unresolvedAnomalies: number;
  }[];
}

export async function generateComparisonPDF(data: ComparisonData): Promise<string> {
  // Simulation d'un délai de génération
  await new Promise(resolve => setTimeout(resolve, 1500));

  console.log(`Génération du PDF de comparaison pour ${data.stations.length} stations...`);

  // Retourne une URL simulée
  return `/api/reports/download/comparison-${Date.now()}`;
}
