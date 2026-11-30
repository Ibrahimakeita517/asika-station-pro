import { db } from "./db";
import { subscriptionPlans, subscriptions, subscriptionPayments, companies } from "./db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const companyId = "e00df1ae-7308-437e-a083-ab49d86ac3bf";

  console.log("Seeding SaaS plans...");

  // 1. Création des plans
  const plans = await db.insert(subscriptionPlans).values([
    {
      name: "BASIC",
      description: "Pour les petites stations indépendantes",
      price: "25000",
      durationDays: 30,
      maxStations: 1,
      maxUsers: 3,
      features: "Gestion ventes, Stocks de base",
      status: "ACTIVE"
    },
    {
      name: "STANDARD",
      description: "Idéal pour une gestion complète",
      price: "75000",
      durationDays: 30,
      maxStations: 3,
      maxUsers: 10,
      features: "Gestion ventes, Stocks, Dépenses, Rapports PDF",
      status: "ACTIVE"
    },
    {
      name: "PREMIUM",
      description: "Le top pour les réseaux de stations",
      price: "150000",
      durationDays: 30,
      maxStations: 10,
      maxUsers: 50,
      features: "Tout illimité, Audit, Support prioritaire, Multi-station",
      status: "ACTIVE"
    }
  ]).returning();

  console.log("Plans created:", plans.length);

  // 2. Création d'un abonnement pour votre entreprise (Plan Premium)
  const premiumPlan = plans.find(p => p.name === "PREMIUM");
  if (premiumPlan) {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + 30);

    const [sub] = await db.insert(subscriptions).values({
      companyId: companyId,
      planId: premiumPlan.id,
      startDate: startDate,
      endDate: endDate,
      status: "ACTIVE"
    }).returning();

    // 3. Simulation de 2 paiements confirmés pour remplir le graphique
    await db.insert(subscriptionPayments).values([
      {
        companyId: companyId,
        subscriptionId: sub.id,
        amount: "150000",
        method: "TRANSFER",
        status: "CONFIRMED",
        reference: "TRF-MALI-001",
        paymentDate: new Date(new Date().setMonth(new Date().getMonth() - 1))
      },
      {
        companyId: companyId,
        subscriptionId: sub.id,
        amount: "150000",
        method: "ORANGE_MONEY",
        status: "CONFIRMED",
        reference: "OM-998231",
        paymentDate: new Date()
      }
    ]);

    // Mettre l'entreprise en ACTIVE
    await db.update(companies).set({ status: "ACTIVE" }).where(eq(companies.id, companyId));
  }

  console.log("SaaS Seeding complete.");
}

main();
