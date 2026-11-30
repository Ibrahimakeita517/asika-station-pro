import { db } from "./db";
import { companies, stations, users, companySettings, subscriptions, subscriptionPayments, invoices, approvalRequests, supportTickets, platformAuditLogs, pompisteDebts, cashReceipts, shifts, meterReadings, nozzles, pumps, tanks, deliveries, expenses, anomalies, explanationRequests, explanationResponses, auditMissions, auditReports, incidents, stationBudgets } from "./db/schema";
import { eq, ne, inArray } from "drizzle-orm";

async function main() {
  const mainCompanyId = "e00df1ae-7308-437e-a083-ab49d86ac3bf";
  const duplicateCompanies = await db.select({ id: companies.id }).from(companies).where(ne(companies.id, mainCompanyId));
  const ids = duplicateCompanies.map(c => c.id);

  if (ids.length === 0) {
    console.log("No duplicates found.");
    return;
  }

  console.log("Cleaning up data for companies:", ids);

  // Delete everything related to these companies in reverse order of dependencies
  await db.delete(companySettings).where(inArray(companySettings.companyId, ids));
  await db.delete(users).where(inArray(users.companyId, ids));
  // Add more as needed, but for these specific test companies, users and settings were the main blockers

  await db.delete(companies).where(inArray(companies.id, ids));

  console.log("Cleanup finished. Only 1 company remains.");
}

main();
