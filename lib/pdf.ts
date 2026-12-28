import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Extension des types pour autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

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

export interface PlatformStatsReportData {
  days: number;
  totalUsers: number;
  growth: string;
  avgRevenuePerClient: number;
  revenueHistory: { month: string; amount: number }[];
  revenueCurrentPeriod: number;
}

export interface GlobalNetworkReportData {
  date: string;
  stats: {
    totalCA: number;
    totalReceived: number;
    totalPending: number;
    totalGap: number;
    totalVolume: number;
  };
  quotas: {
    label: string;
    current: number;
    target: number;
    suffix?: string;
  }[];
}

export interface StationReportData {
  stationName: string;
  period: string;
  date: string;
  commercial: {
    theoretical: number;
    received: number;
    pending: number;
  };
  tanks: {
    type: string;
    name: string;
    current: number;
    capacity: number;
    percent: number;
    isLow: boolean;
  }[];
  live: {
    activePompistes: number;
    activePumps: number;
  };
}

/**
 * Genere un PDF de statistiques plateforme pour le SuperAdmin
 */
export async function generatePlatformStatsPDF(data: PlatformStatsReportData): Promise<string> {
  const doc = new jsPDF();
  const now = new Date();

  doc.setFontSize(22);
  doc.setTextColor(249, 115, 22); // brand-orange
  doc.text('ASIKA STATION PRO', 105, 20, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(31, 41, 55);
  doc.text('Rapport de Performance Plateforme', 105, 32, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text(`Periode : ${data.days} jours | Genere le : ${now.toLocaleDateString('fr-FR')}`, 105, 40, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('Indicateurs SaaS', 20, 55);

  const summaryData = [
    ['Utilisateurs Totaux', data.totalUsers.toString()],
    ['Croissance Clients', `${data.growth}%`],
    ['Revenu Moyen / Client', `${data.avgRevenuePerClient.toLocaleString()} FCFA`],
    ['Revenus Periode', `${data.revenueCurrentPeriod.toLocaleString()} FCFA`]
  ];

  doc.autoTable({
    startY: 60,
    head: [['Indicateur', 'Valeur']],
    body: summaryData,
    theme: 'striped',
    headStyles: { fillColor: [31, 41, 55] },
  });

  doc.text('Historique des Revenus', 20, (doc as any).lastAutoTable.finalY + 15);
  const historyData = data.revenueHistory.map(h => [h.month, `${h.amount.toLocaleString()} FCFA`]);

  doc.autoTable({
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [['Mois', 'Montant']],
    body: historyData,
    theme: 'grid',
    headStyles: { fillColor: [249, 115, 22] },
  });

  const pdfBlob = doc.output('blob');
  return URL.createObjectURL(pdfBlob);
}

/**
 * Genere un PDF de rapport global reseau pour le PDG
 */
export async function generateGlobalNetworkPDF(data: GlobalNetworkReportData): Promise<string> {
  const doc = new jsPDF();

  doc.setFontSize(22);
  doc.setTextColor(249, 115, 22);
  doc.text('ASIKA STATION PRO', 105, 20, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(31, 41, 55);
  doc.text('Rapport Global de Pilotage Reseau', 105, 32, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text(`Genere le : ${data.date}`, 105, 40, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('Indicateurs Financiers Globaux', 20, 55);

  const financialData = [
    ["Chiffre d'Affaires Theorique", `${data.stats.totalCA.toLocaleString()} FCFA`],
    ["Recettes Encassees", `${data.stats.totalReceived.toLocaleString()} FCFA`],
    ["Reste a Encaisser", `${data.stats.totalPending.toLocaleString()} FCFA`],
    ["Ecart Global (Cash)", `${data.stats.totalGap.toLocaleString()} FCFA`],
    ["Volume Total Vendu", `${data.stats.totalVolume.toLocaleString()} L`]
  ];

  doc.autoTable({
    startY: 60,
    head: [['Indicateur', 'Valeur']],
    body: financialData,
    theme: 'striped',
    headStyles: { fillColor: [31, 41, 55] },
  });

  doc.text('Objectifs et Quotas Mensuels', 20, (doc as any).lastAutoTable.finalY + 15);
  const quotaData = data.quotas.map(q => [
    q.label,
    `${q.current.toLocaleString()}${q.suffix || ''}`,
    `${q.target.toLocaleString()}${q.suffix || ''}`,
    `${Math.round((q.current / q.target) * 100)}%`
  ]);

  doc.autoTable({
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [['Categorie', 'Actuel', 'Cible', 'Realisation']],
    body: quotaData,
    theme: 'grid',
    headStyles: { fillColor: [249, 115, 22] },
  });

  const pdfBlob = doc.output('blob');
  return URL.createObjectURL(pdfBlob);
}

/**
 * Genere un PDF de rapport de station pour le Gerant
 */
export async function generateStationReportPDF(data: StationReportData): Promise<string> {
  const doc = new jsPDF();

  doc.setFontSize(22);
  doc.setTextColor(249, 115, 22);
  doc.text('ASIKA STATION PRO', 105, 20, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(31, 41, 55);
  doc.text(`Rapport d'Activite : ${data.stationName}`, 105, 32, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text(`Periode : ${data.period} | Genere le : ${data.date}`, 105, 40, { align: 'center' });

  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('Performance Commerciale', 20, 55);

  const commData = [
    ["CA Theorique", `${data.commercial.theoretical.toLocaleString()} FCFA`],
    ["Recettes Confirmees", `${data.commercial.received.toLocaleString()} FCFA`],
    ["Reste a Recevoir", `${data.commercial.pending.toLocaleString()} FCFA`]
  ];

  doc.autoTable({
    startY: 60,
    head: [['Indicateur', 'Valeur']],
    body: commData,
    theme: 'striped',
    headStyles: { fillColor: [31, 41, 55] },
  });

  doc.text('Etat des Stocks (Cuves)', 20, (doc as any).lastAutoTable.finalY + 15);
  const tankData = data.tanks.map(t => [
    t.name,
    t.type,
    `${t.current.toLocaleString()} L`,
    `${t.capacity.toLocaleString()} L`,
    `${Math.round(t.percent)}%`,
    t.isLow ? 'ALERTE' : 'OK'
  ]);

  doc.autoTable({
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [['Cuve', 'Type', 'Actuel', 'Capacite', '%', 'Statut']],
    body: tankData,
    theme: 'grid',
    headStyles: { fillColor: [249, 115, 22] },
  });

  const pdfBlob = doc.output('blob');
  return URL.createObjectURL(pdfBlob);
}

/**
 * Genere un PDF de comparaison des stations cote client
 */
export async function generateComparisonPDF(data: ComparisonData): Promise<string> {
  const doc = new jsPDF();
  const now = new Date();

  doc.setFontSize(20);
  doc.setTextColor(249, 115, 22);
  doc.text('Station Pro', 105, 15, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(31, 41, 55);
  doc.text('Rapport Comparatif des Stations', 105, 25, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text(`Genere le : ${now.toLocaleDateString('fr-FR')} a ${now.toLocaleTimeString('fr-FR')}`, 105, 32, { align: 'center' });

  const tableData = data.stations.map(s => [
    s.name,
    s.location || 'N/A',
    `${s.litersSold.toLocaleString()} L`,
    `${s.theoreticalCA.toLocaleString()} FCFA`,
    `${s.expenses.toLocaleString()} FCFA`,
    `${s.margin.toLocaleString()} FCFA`,
    `${s.stockLevel}%`,
    `${s.gap.toLocaleString()} FCFA`
  ]);

  doc.autoTable({
    startY: 40,
    head: [['Station', 'Localisation', 'Litres', 'CA Theorique', 'Depenses', 'Marge', 'Stock', 'Ecart']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [249, 115, 22] },
    styles: { fontSize: 8 },
    columnStyles: {
      0: { fontStyle: 'bold' },
      7: { textColor: [220, 38, 38] }
    }
  });

  const pdfBlob = doc.output('blob');
  return URL.createObjectURL(pdfBlob);
}

export interface InvoicePDFData {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  company: {
    name: string;
    address: string;
    nif: string;
  };
  plan: {
    name: string;
    price: number;
    billingInterval: number;
  };
  amount: number;
}

/**
 * Genere un PDF de facture pour le SuperAdmin
 */
export async function generateInvoicePDF(data: InvoicePDFData): Promise<string> {
  const doc = new jsPDF();

  doc.setFontSize(22);
  doc.setTextColor(249, 115, 22);
  doc.text('ASIKA STATION PRO', 105, 20, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(31, 41, 55);
  doc.text(`FACTURE N° ${data.invoiceNumber}`, 105, 32, { align: 'center' });

  // Client Info
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('DESTINATAIRE :', 20, 50);
  doc.setFontSize(10);
  doc.text(data.company.name, 20, 57);
  doc.text(data.company.address, 20, 62);
  doc.text(`NIF: ${data.company.nif}`, 20, 67);

  // Invoice Details
  doc.setFontSize(12);
  doc.text('DETAILS :', 130, 50);
  doc.setFontSize(10);
  doc.text(`Date d'emission : ${data.issueDate}`, 130, 57);
  doc.text(`Echeance : ${data.dueDate}`, 130, 62);

  const invoiceItems = [
    [
      `Abonnement ${data.plan.name}`,
      `${data.plan.billingInterval} mois`,
      `${data.plan.price.toLocaleString()} FCFA`,
      `${data.amount.toLocaleString()} FCFA`
    ]
  ];

  doc.autoTable({
    startY: 80,
    head: [['Description', 'Periode', 'Prix Unitaire', 'Total']],
    body: invoiceItems,
    theme: 'striped',
    headStyles: { fillColor: [31, 41, 55] },
  });

  doc.setFontSize(14);
  doc.text(`Total a payer : ${data.amount.toLocaleString()} FCFA`, 190, (doc as any).lastAutoTable.finalY + 20, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  doc.text('Merci de votre confiance.', 105, 280, { align: 'center' });

  const pdfBlob = doc.output('blob');
  return URL.createObjectURL(pdfBlob);
}
