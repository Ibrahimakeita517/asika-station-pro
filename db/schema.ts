import { pgTable, text, timestamp, integer, boolean, numeric, uuid, pgEnum, primaryKey } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// --- ENUMS ---
export const fuelTypeEnum = pgEnum("fuel_type", ["ESSENCE", "GASOIL", "AUTRE"]);
export const statusEnum = pgEnum("status", ["ACTIVE", "INACTIVE", "MAINTENANCE"]);
export const shiftStatusEnum = pgEnum("shift_status", ["OPEN", "HANDOVER_PENDING", "CLOSED"]);
export const companyStatusEnum = pgEnum("company_status", ["TRIAL", "ACTIVE", "SUSPENDED", "EXPIRED", "ARCHIVED"]);
export const anomalyStatusEnum = pgEnum("anomaly_status", ["NEW", "IN_ANALYSIS", "EXPLANATION_REQUESTED", "WAITING_RESPONSE", "RESOLVED", "ESCALATED", "DISMISSED"]);
export const severityEnum = pgEnum("severity", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export const subscriptionPlanStatusEnum = pgEnum("subscription_plan_status", ["ACTIVE", "INACTIVE"]);
export const paymentStatusEnum = pgEnum("payment_status", ["PENDING", "CONFIRMED", "REFUSED", "CANCELLED", "REFUNDED"]);
export const paymentMethodEnum = pgEnum("payment_method", ["CASH", "TRANSFER", "ORANGE_MONEY", "MOOV_MONEY", "OTHER"]);
export const supportTicketStatusEnum = pgEnum("support_ticket_status", ["NEW", "IN_PROGRESS", "WAITING_RESPONSE", "RESOLVED", "CLOSED"]);
export const priorityEnum = pgEnum("priority", ["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

// --- TABLES ---

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  nif: text("nif"),
  status: companyStatusEnum("status").default("TRIAL").notNull(),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stations = pgTable("stations", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  name: text("name").notNull(),
  location: text("location"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  companyId: uuid("company_id").references(() => companies.id),
  stationId: uuid("station_id").references(() => stations.id),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  password: text("password"),
  photoUrl: text("photo_url"),
  role: text("role").default("POMPISTE").notNull(),
  permissions: text("permissions"), // JSON string pour les accès spécifiques (ex: ["/superadmin/companies", "/superadmin/reports"])
  status: statusEnum("status").default("ACTIVE").notNull(),
  sessionVersion: integer("session_version").default(0).notNull(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  twoFactorSecret: text("two_factor_secret"),
  assignedPumpId: uuid("assigned_pump_id").references(() => pumps.id), // La pompe affectée par le gérant
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const pumps = pgTable("pumps", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  name: text("name").notNull(),
  status: statusEnum("status").default("ACTIVE").notNull(),
});

export const nozzles = pgTable("nozzles", {
  id: uuid("id").defaultRandom().primaryKey(),
  pumpId: uuid("pump_id").notNull().references(() => pumps.id),
  fuelType: fuelTypeEnum("fuel_type").notNull(),
  lastIndex: numeric("last_index", { precision: 20, scale: 2 }).default("0").notNull(),
  status: statusEnum("status").default("ACTIVE").notNull(),
});

export const fuelPrices = pgTable("fuel_prices", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  fuelType: fuelTypeEnum("fuel_type").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  status: text("status").default("PENDING").notNull(),
  requestedById: text("requested_by_id").references(() => users.id),
  approvedById: text("approved_by_id").references(() => users.id),
  activeFrom: timestamp("active_from").defaultNow().notNull(),
  approvedAt: timestamp("approved_at"),
});

export const shifts = pgTable("shifts", {
  id: uuid("id").defaultRandom().primaryKey(),
  pompisteId: text("pompiste_id").notNull().references(() => users.id),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  status: shiftStatusEnum("status").default("OPEN").notNull(),
  totalAmountCalculated: numeric("total_amount_calculated", { precision: 20, scale: 2 }).default("0"),
});

export const meterReadings = pgTable("meter_readings", {
  id: uuid("id").defaultRandom().primaryKey(),
  shiftId: uuid("shift_id").notNull().references(() => shifts.id),
  nozzleId: uuid("nozzle_id").notNull().references(() => nozzles.id),
  startIndex: numeric("start_index", { precision: 20, scale: 2 }).notNull(),
  endIndex: numeric("end_index", { precision: 20, scale: 2 }),
  fuelPrice: numeric("fuel_price", { precision: 12, scale: 2 }).notNull(),
  litersSold: numeric("liters_sold", { precision: 20, scale: 2 }).default("0"),
  amount: numeric("amount", { precision: 20, scale: 2 }).default("0"),
  isHandover: boolean("is_handover").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const handovers = pgTable("handovers", {
  id: uuid("id").defaultRandom().primaryKey(),
  outgoingShiftId: uuid("outgoing_shift_id").notNull().references(() => shifts.id),
  incomingShiftId: uuid("incoming_shift_id").references(() => shifts.id),
  status: text("status").default("PENDING").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tanks = pgTable("tanks", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  fuelType: fuelTypeEnum("fuel_type").notNull(),
  name: text("name").notNull(),
  capacity: numeric("capacity", { precision: 20, scale: 2 }).notNull(),
  currentStock: numeric("current_stock", { precision: 20, scale: 2 }).default("0").notNull(),
  alertThreshold: numeric("alert_threshold", { precision: 20, scale: 2 }).default("500").notNull(),
  lastInventoryDate: timestamp("last_inventory_date"),
});

export const cashReceipts = pgTable("cash_receipts", {
  id: uuid("id").defaultRandom().primaryKey(),
  shiftId: uuid("shift_id").notNull().references(() => shifts.id),
  managerId: text("manager_id").notNull().references(() => users.id),
  amountExpected: numeric("amount_expected", { precision: 20, scale: 2 }).notNull(),
  amountReceived: numeric("amount_received", { precision: 20, scale: 2 }).notNull(),
  gap: numeric("gap", { precision: 20, scale: 2 }).default("0").notNull(),
  status: text("status").notNull(),
  notes: text("notes"),
  receivedAt: timestamp("received_at").defaultNow().notNull(),
});

export const pompisteDebts = pgTable("pompiste_debts", {
  id: uuid("id").defaultRandom().primaryKey(),
  pompisteId: text("pompiste_id").notNull().references(() => users.id),
  shiftId: uuid("shift_id").references(() => shifts.id),
  receiptId: uuid("receipt_id").references(() => cashReceipts.id),
  amount: numeric("amount", { precision: 20, scale: 2 }).notNull(),
  status: text("status").default("UNPAID").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  paidAt: timestamp("paid_at"),
});

export const suppliers = pgTable("suppliers", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
});

export const deliveries = pgTable("deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  supplierId: uuid("supplier_id").notNull().references(() => suppliers.id),
  tankId: uuid("tank_id").notNull().references(() => tanks.id),
  quantityOrdered: numeric("quantity_ordered", { precision: 20, scale: 2 }).notNull(),
  quantityReceived: numeric("quantity_received", { precision: 20, scale: 2 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  totalAmount: numeric("total_amount", { precision: 20, scale: 2 }).notNull(),
  deliveryNoteRef: text("delivery_note_ref"),
  receivedById: text("received_by_id").notNull().references(() => users.id),
  receivedAt: timestamp("received_at").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  category: text("category").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 20, scale: 2 }).notNull(),
  recordedById: text("recorded_by_id").notNull().references(() => users.id),
  date: timestamp("date").defaultNow().notNull(),
  receiptUrl: text("receipt_url"),
});

export const anomalies = pgTable("anomalies", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  category: text("category").notNull(),
  type: text("type").notNull(),
  severity: severityEnum("severity").default("MEDIUM").notNull(),
  status: anomalyStatusEnum("status").default("NEW").notNull(),
  description: text("description").notNull(),
  relatedObjectId: uuid("related_object_id"),
  relatedUserId: text("related_user_id").references(() => users.id),
  detectedById: text("detected_by_id").notNull().references(() => users.id),
  detectedAt: timestamp("detected_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
  resolutionNote: text("resolution_note"),
});

export const explanationRequests = pgTable("explanation_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  anomalyId: uuid("anomaly_id").notNull().references(() => anomalies.id),
  fromUserId: text("from_user_id").notNull().references(() => users.id),
  toUserId: text("to_user_id").notNull().references(() => users.id),
  question: text("question").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  deadline: timestamp("deadline"),
});

export const explanationResponses = pgTable("explanation_responses", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().references(() => explanationRequests.id),
  userId: text("user_id").notNull().references(() => users.id),
  response: text("response").notNull(),
  attachmentUrl: text("attachment_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditMissions = pgTable("audit_missions", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  controllerId: text("controller_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  scheduledAt: timestamp("scheduled_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  status: text("status").default("PLANNED").notNull(),
  notes: text("notes"),
});

export const auditReports = pgTable("audit_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  controllerId: text("controller_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  summary: text("summary"),
  content: text("content"),
  pdfUrl: text("pdf_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const incidents = pgTable("incidents", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  reporterId: text("reporter_id").notNull().references(() => users.id),
  pumpId: uuid("pump_id").references(() => pumps.id),
  nozzleId: uuid("nozzle_id").references(() => nozzles.id),
  type: text("type").notNull(),
  description: text("description").notNull(),
  status: text("status").default("OPEN").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const companySettings = pgTable("company_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id).unique(),
  expenseApprovalThreshold: numeric("expense_approval_threshold", { precision: 20, scale: 2 }).default("500000"),
  cashGapAlertThreshold: numeric("cash_gap_alert_threshold", { precision: 20, scale: 2 }).default("25000").notNull(),
  currency: text("currency").default("FCFA"),
  logoUrl: text("logo_url"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const stationBudgets = pgTable("station_budgets", {
  id: uuid("id").defaultRandom().primaryKey(),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  amountPlanned: numeric("amount_planned", { precision: 20, scale: 2 }).notNull(),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const approvalRequests = pgTable("approval_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  stationId: uuid("station_id").notNull().references(() => stations.id),
  requesterId: text("requester_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 20, scale: 2 }),
  relatedObjectId: uuid("related_object_id"),
  status: text("status").default("PENDING").notNull(),
  justificationUrl: text("justification_url"),
  decisionNote: text("decision_note"),
  decidedAt: timestamp("decided_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const subscriptionPlans = pgTable("subscription_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 20, scale: 2 }).notNull(),
  durationDays: integer("duration_days").notNull(),
  maxStations: integer("max_stations").notNull(),
  maxUsers: integer("max_users").notNull(),
  features: text("features"),
  status: subscriptionPlanStatusEnum("status").default("ACTIVE").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  planId: uuid("plan_id").notNull().references(() => subscriptionPlans.id),
  startDate: timestamp("start_date").defaultNow().notNull(),
  endDate: timestamp("end_date").notNull(),
  billingIntervalMonths: integer("billing_interval_months").default(1).notNull(),
  status: text("status").default("ACTIVE").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const subscriptionPayments = pgTable("subscription_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  subscriptionId: uuid("subscription_id").references(() => subscriptions.id),
  amount: numeric("amount", { precision: 20, scale: 2 }).notNull(),
  paymentDate: timestamp("payment_date").defaultNow().notNull(),
  method: paymentMethodEnum("method").notNull(),
  status: paymentStatusEnum("status").default("PENDING").notNull(),
  reference: text("reference"),
  notes: text("notes"),
  verifiedById: text("verified_by_id").references(() => users.id),
  verifiedAt: timestamp("verified_at"),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  subscriptionId: uuid("subscription_id").references(() => subscriptions.id),
  paymentId: uuid("payment_id").references(() => subscriptionPayments.id),
  amount: numeric("amount", { precision: 20, scale: 2 }).notNull(),
  issueDate: timestamp("issue_date").defaultNow().notNull(),
  dueDate: timestamp("due_date"),
  status: text("status").default("UNPAID").notNull(),
  pdfUrl: text("pdf_url"),
});

export const platformSettings = pgTable("platform_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").default("ASIKA STATIONS").notNull(),
  logoUrl: text("logo_url"),
  supportEmail: text("support_email"),
  supportPhone: text("support_phone"),
  address: text("address"),
  currency: text("currency").default("FCFA").notNull(),
  trialPeriodDays: integer("trial_period_days").default(14).notNull(),
  gracePeriodDays: integer("grace_period_days").default(3).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  userId: text("user_id").notNull().references(() => users.id),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  priority: priorityEnum("priority").default("MEDIUM").notNull(),
  status: supportTicketStatusEnum("status").default("NEW").notNull(),
  assignedToId: text("assigned_to_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformAuditLogs = pgTable("platform_audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const platformSecurityEvents = pgTable("platform_security_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventType: text("event_type").notNull(),
  identifier: text("identifier"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetType: text("target_type").notNull(), // "ALL", "COMPANIES", "ROLES"
  targetIds: text("target_ids"), // JSON array of company IDs or roles
  channels: text("channels"), // JSON array ["PUSH", "EMAIL"]
  status: text("status").default("SENT").notNull(),
  type: text("type").default("info").notNull(), // "info", "alert", "system"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  senderId: text("sender_id").references(() => users.id),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subscription: text("subscription").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- RELATIONS ---

export const companyRelations = relations(companies, ({ one, many }) => ({
  stations: many(stations),
  users: many(users),
  suppliers: many(suppliers),
  anomalies: many(anomalies),
  auditReports: many(auditReports),
  subscriptions: many(subscriptions),
  invoices: many(invoices),
  settings: one(companySettings, { fields: [companies.id], references: [companySettings.companyId] }),
  subscriptionPayments: many(subscriptionPayments),
  approvalRequests: many(approvalRequests),
  supportTickets: many(supportTickets),
}));

export const stationRelations = relations(stations, ({ one, many }) => ({
  company: one(companies, { fields: [stations.companyId], references: [companies.id] }),
  users: many(users),
  pumps: many(pumps),
  fuelPrices: many(fuelPrices),
  shifts: many(shifts),
  tanks: many(tanks),
  deliveries: many(deliveries),
  expenses: many(expenses),
  anomalies: many(anomalies),
  auditMissions: many(auditMissions),
  auditReports: many(auditReports),
  incidents: many(incidents),
  budgets: many(stationBudgets),
  approvalRequests: many(approvalRequests),
}));

export const userRelations = relations(users, ({ one, many }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
  station: one(stations, { fields: [users.stationId], references: [stations.id] }),
  shifts: many(shifts),
  debts: many(pompisteDebts),
  pushSubscriptions: many(pushSubscriptions),
  requestedFuelPrices: many(fuelPrices, { relationName: "priceRequester" }),
  approvedFuelPrices: many(fuelPrices, { relationName: "priceApprover" }),
  detectedAnomalies: many(anomalies, { relationName: "anomalyDetector" }),
  targetAnomalies: many(anomalies, { relationName: "anomalyTarget" }),
  sentExplanations: many(explanationRequests, { relationName: "explanationSender" }),
  receivedExplanations: many(explanationRequests, { relationName: "explanationRecipient" }),
  managedReceipts: many(cashReceipts),
  receivedDeliveries: many(deliveries),
  recordedExpenses: many(expenses),
  missionController: many(auditMissions),
  reportController: many(auditReports),
  reportedIncidents: many(incidents),
  requestedApprovals: many(approvalRequests),
  verifiedPayments: many(subscriptionPayments),
  createdTickets: many(supportTickets, { relationName: "ticketCreator" }),
  assignedTickets: many(supportTickets, { relationName: "ticketAssignee" }),
  auditLogs: many(platformAuditLogs),
  explanationResponses: many(explanationResponses),
}));

export const pumpRelations = relations(pumps, ({ one, many }) => ({
  station: one(stations, { fields: [pumps.stationId], references: [stations.id] }),
  nozzles: many(nozzles),
  incidents: many(incidents),
}));

export const nozzleRelations = relations(nozzles, ({ one, many }) => ({
  pump: one(pumps, { fields: [nozzles.pumpId], references: [pumps.id] }),
  meterReadings: many(meterReadings),
  incidents: many(incidents),
}));

export const fuelPriceRelations = relations(fuelPrices, ({ one }) => ({
  station: one(stations, { fields: [fuelPrices.stationId], references: [stations.id] }),
  requestedBy: one(users, { fields: [fuelPrices.requestedById], references: [users.id], relationName: "priceRequester" }),
  approvedBy: one(users, { fields: [fuelPrices.approvedById], references: [users.id], relationName: "priceApprover" }),
}));

export const shiftRelations = relations(shifts, ({ one, many }) => ({
  pompiste: one(users, { fields: [shifts.pompisteId], references: [users.id] }),
  station: one(stations, { fields: [shifts.stationId], references: [stations.id] }),
  meterReadings: many(meterReadings),
  cashReceipts: many(cashReceipts, { relationName: "shiftToReceipt" }),
  outgoingHandover: many(handovers, { relationName: "outgoing" }),
  incomingHandover: many(handovers, { relationName: "incoming" }),
  debts: many(pompisteDebts),
}));

export const meterReadingRelations = relations(meterReadings, ({ one }) => ({
  shift: one(shifts, { fields: [meterReadings.shiftId], references: [shifts.id] }),
  nozzle: one(nozzles, { fields: [meterReadings.nozzleId], references: [nozzles.id] }),
}));

export const handoverRelations = relations(handovers, ({ one }) => ({
  outgoingShift: one(shifts, { fields: [handovers.outgoingShiftId], references: [shifts.id], relationName: "outgoing" }),
  incomingShift: one(shifts, { fields: [handovers.incomingShiftId], references: [shifts.id], relationName: "incoming" }),
}));

export const tankRelations = relations(tanks, ({ one, many }) => ({
  station: one(stations, { fields: [tanks.stationId], references: [stations.id] }),
  deliveries: many(deliveries),
}));

export const cashReceiptRelations = relations(cashReceipts, ({ one, many }) => ({
  shift: one(shifts, { fields: [cashReceipts.shiftId], references: [shifts.id], relationName: "shiftToReceipt" }),
  manager: one(users, { fields: [cashReceipts.managerId], references: [users.id] }),
  debts: many(pompisteDebts),
}));

export const pompisteDebtRelations = relations(pompisteDebts, ({ one }) => ({
  pompiste: one(users, { fields: [pompisteDebts.pompisteId], references: [users.id] }),
  shift: one(shifts, { fields: [pompisteDebts.shiftId], references: [shifts.id] }),
  receipt: one(cashReceipts, { fields: [pompisteDebts.receiptId], references: [cashReceipts.id] }),
}));

export const supplierRelations = relations(suppliers, ({ one, many }) => ({
  company: one(companies, { fields: [suppliers.companyId], references: [companies.id] }),
  deliveries: many(deliveries),
}));

export const deliveryRelations = relations(deliveries, ({ one }) => ({
  station: one(stations, { fields: [deliveries.stationId], references: [stations.id] }),
  supplier: one(suppliers, { fields: [deliveries.supplierId], references: [suppliers.id] }),
  tank: one(tanks, { fields: [deliveries.tankId], references: [tanks.id] }),
  receivedBy: one(users, { fields: [deliveries.receivedById], references: [users.id] }),
}));

export const expenseRelations = relations(expenses, ({ one }) => ({
  station: one(stations, { fields: [expenses.stationId], references: [stations.id] }),
  recordedBy: one(users, { fields: [expenses.recordedById], references: [users.id] }),
}));

export const anomalyRelations = relations(anomalies, ({ one, many }) => ({
  company: one(companies, { fields: [anomalies.companyId], references: [companies.id] }),
  station: one(stations, { fields: [anomalies.stationId], references: [stations.id] }),
  detectedBy: one(users, { fields: [anomalies.detectedById], references: [users.id], relationName: "anomalyDetector" }),
  relatedUser: one(users, { fields: [anomalies.relatedUserId], references: [users.id], relationName: "anomalyTarget" }),
  explanations: many(explanationRequests),
}));

export const explanationRequestRelations = relations(explanationRequests, ({ one, many }) => ({
  anomaly: one(anomalies, { fields: [explanationRequests.anomalyId], references: [anomalies.id] }),
  fromUser: one(users, { fields: [explanationRequests.fromUserId], references: [users.id], relationName: "explanationSender" }),
  toUser: one(users, { fields: [explanationRequests.toUserId], references: [users.id], relationName: "explanationRecipient" }),
  responses: many(explanationResponses),
}));

export const explanationResponseRelations = relations(explanationResponses, ({ one }) => ({
  request: one(explanationRequests, { fields: [explanationResponses.requestId], references: [explanationRequests.id] }),
  user: one(users, { fields: [explanationResponses.userId], references: [users.id] }),
}));

export const auditMissionRelations = relations(auditMissions, ({ one }) => ({
  station: one(stations, { fields: [auditMissions.stationId], references: [stations.id] }),
  controller: one(users, { fields: [auditMissions.controllerId], references: [users.id] }),
}));

export const auditReportRelations = relations(auditReports, ({ one }) => ({
  company: one(companies, { fields: [auditReports.companyId], references: [companies.id] }),
  station: one(stations, { fields: [auditReports.stationId], references: [stations.id] }),
  controller: one(users, { fields: [auditReports.controllerId], references: [users.id] }),
}));

export const incidentRelations = relations(incidents, ({ one }) => ({
  station: one(stations, { fields: [incidents.stationId], references: [stations.id] }),
  reporter: one(users, { fields: [incidents.reporterId], references: [users.id] }),
  pump: one(pumps, { fields: [incidents.pumpId], references: [pumps.id] }),
  nozzle: one(nozzles, { fields: [incidents.nozzleId], references: [nozzles.id] }),
}));

export const companySettingsRelations = relations(companySettings, ({ one }) => ({
  company: one(companies, { fields: [companySettings.companyId], references: [companies.id] }),
}));

export const stationBudgetRelations = relations(stationBudgets, ({ one }) => ({
  station: one(stations, { fields: [stationBudgets.stationId], references: [stations.id] }),
}));

export const approvalRequestRelations = relations(approvalRequests, ({ one }) => ({
  company: one(companies, { fields: [approvalRequests.companyId], references: [companies.id] }),
  station: one(stations, { fields: [approvalRequests.stationId], references: [stations.id] }),
  requester: one(users, { fields: [approvalRequests.requesterId], references: [users.id] }),
}));

export const subscriptionPlanRelations = relations(subscriptionPlans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const subscriptionRelations = relations(subscriptions, ({ one, many }) => ({
  company: one(companies, { fields: [subscriptions.companyId], references: [companies.id] }),
  plan: one(subscriptionPlans, { fields: [subscriptions.planId], references: [subscriptionPlans.id] }),
  payments: many(subscriptionPayments),
  invoices: many(invoices),
}));

export const subscriptionPaymentRelations = relations(subscriptionPayments, ({ one, many }) => ({
  company: one(companies, { fields: [subscriptionPayments.companyId], references: [companies.id] }),
  subscription: one(subscriptions, { fields: [subscriptionPayments.subscriptionId], references: [subscriptions.id] }),
  verifiedBy: one(users, { fields: [subscriptionPayments.verifiedById], references: [users.id] }),
  invoices: many(invoices),
}));

export const invoiceRelations = relations(invoices, ({ one }) => ({
  company: one(companies, { fields: [invoices.companyId], references: [companies.id] }),
  subscription: one(subscriptions, { fields: [invoices.subscriptionId], references: [subscriptions.id] }),
  payment: one(subscriptionPayments, { fields: [invoices.paymentId], references: [subscriptionPayments.id] }),
}));

export const supportTicketRelations = relations(supportTickets, ({ one }) => ({
  company: one(companies, { fields: [supportTickets.companyId], references: [companies.id] }),
  user: one(users, { fields: [supportTickets.userId], references: [users.id], relationName: "ticketCreator" }),
  assignedTo: one(users, { fields: [supportTickets.assignedToId], references: [users.id], relationName: "ticketAssignee" }),
}));

export const platformAuditLogRelations = relations(platformAuditLogs, ({ one }) => ({
  user: one(users, { fields: [platformAuditLogs.userId], references: [users.id] }),
}));

export const pushSubscriptionRelations = relations(pushSubscriptions, ({ one }) => ({
  user: one(users, { fields: [pushSubscriptions.userId], references: [users.id] }),
}));
