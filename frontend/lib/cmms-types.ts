import { AuthUser } from "./auth/types";

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  pagination: Pagination;
};

export type AssetRecord = {
  id: string;
  assetCode: string;
  name: string;
  serialNumber?: string | null;
  equipmentType: string;
  location: string;
  manufacturer?: string | null;
  model?: string | null;
  installedAt: string;
  status: "ACTIVE" | "IN_MAINTENANCE" | "INACTIVE";
  runHours: number;
  criticalityScore: number;
  replacementCost?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  warranties?: Array<{
    id: string;
    providerName: string;
    startDate: string;
    endDate: string;
    status: string;
  }>;
  tickets?: TicketRecord[];
  workOrders?: WorkOrderRecord[];
  schedules?: ScheduleRecord[];
};

export type TicketRecord = {
  id: string;
  ticketCode: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  assetId: string;
  requesterId: string;
  assignedTechnicianId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  asset?: AssetRecord;
  requester?: AuthUser;
  assignedTechnician?: AuthUser | null;
  workOrder?: WorkOrderRecord | null;
};

export type WorkOrderStatus =
  | "OPEN"
  | "PLANNED"
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "VERIFIED"
  | "CLOSED"
  | "CANCELLED";

export type WorkOrderLogRecord = {
  id: string;
  workOrderId?: string;
  description: string;
  beforeImageUrl?: string | null;
  afterImageUrl?: string | null;
  loggedAt: string;
  userId?: string | null;
  user?: AuthUser | null;
};

export type AuditTrailEntry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt?: string;
  actor?: AuthUser | null;
};

export type WorkOrderRecord = {
  id: string;
  workOrderCode: string;
  title: string;
  description?: string | null;
  resolutionSummary?: string | null;
  type: "PM" | "CM";
  status: WorkOrderStatus;
  assetId: string;
  technicianId?: string | null;
  downtimeMinutes: number;
  laborCost: string;
  partsCost: string;
  totalCost: string;
  startedAt?: string | null;
  completedAt?: string | null;
  verifiedAt?: string | null;
  closedAt?: string | null;
  dueDate?: string | null;
  dueRunHours?: number | null;
  failureMode?: string | null;
  causeCode?: string | null;
  remedyCode?: string | null;
  downtimeCategory?: string | null;
  severity?: string | null;
  safetyImpact?: boolean;
  createdAt?: string;
  updatedAt?: string;
  asset?: AssetRecord;
  technician?: AuthUser | null;
  logs?: WorkOrderLogRecord[];
  partUsages?: Array<{
    id: string;
    quantity: number;
    unitCost: string;
    totalCost: string;
    notes?: string | null;
    part?: PartRecord;
  }>;
  inventoryTransactions?: Array<{
    id: string;
    type: string;
    quantity: number;
    unitCost?: string | null;
    remarks?: string | null;
    transactedAt: string;
    part?: PartRecord;
    createdBy?: AuthUser | null;
  }>;
  auditTrail?: AuditTrailEntry[];
};

export type PartRecord = {
  id: string;
  partCode: string;
  name: string;
  unit: string;
  stockOnHand: number;
  reorderPoint: number;
  averageUnitCost: string;
  location?: string | null;
  supplierId?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  transactions?: Array<{
    id: string;
    type: string;
    quantity: number;
    unitCost?: string | null;
    remarks?: string | null;
    transactedAt: string;
    workOrder?: WorkOrderRecord | null;
  }>;
  usages?: Array<{
    id: string;
    quantity: number;
    totalCost: string;
    notes?: string | null;
    workOrder?: WorkOrderRecord | null;
  }>;
};

export type ScheduleRecord = {
  id: string;
  assetId: string;
  checklistTemplateId?: string | null;
  title: string;
  scheduleType: "TIME_BASED" | "METER_BASED";
  frequencyValue: number;
  frequencyUnit: "DAY" | "WEEK" | "MONTH" | "QUARTER" | "YEAR" | "RUN_HOUR";
  nextDueDate?: string | null;
  nextDueRunHours?: number | null;
  autoGenerateWorkOrder: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  asset?: AssetRecord;
  workOrders?: WorkOrderRecord[];
};

export type OperationalSummary = {
  assetCount: number;
  openTickets: number;
  totalDowntimeMinutes: number;
  totalRepairCost: number;
  mttrMinutes: number;
  mtbfHours: number;
};

export type DashboardMetrics = {
  kpi: {
    totalWorkOrders: number;
    completedWorkOrders: number;
    totalDowntime: number;
    totalCost: number;
    mttr: number;
    mtbf: number;
  };
  workOrdersByStatus: {
    OPEN: number;
    PLANNED?: number;
    SCHEDULED?: number;
    IN_PROGRESS: number;
    COMPLETED: number;
    VERIFIED?: number;
    CLOSED: number;
    CANCELLED: number;
  };
  downtimeTrend: Array<{
    month: string;
    downtime: number;
  }>;
  costTrend: Array<{
    month: string;
    cost: number;
  }>;
  topFailingAssets: Array<{
    assetId: string;
    assetName: string;
    assetCode: string;
    count: number;
    totalDowntime: number;
    totalCost: number;
  }>;
  monthlyData: Array<{
    month: string;
    workOrderCount: number;
    cost: number;
    downtime: number;
    completedCount: number;
    mttr: number;
  }>;
};

export type TechnicianPerformance = {
  summary: {
    totalWorkOrders: number;
    completedWorkOrders: number;
    avgCompletionTime: number;
    onTimeRate: number;
    reworkCount: number;
    pendingWorkOrders: number;
  };
  monthlyPerformance: Array<{
    month: string;
    completedCount: number;
    avgCompletionTime: number;
    onTimeRate: number;
    totalWorkOrders: number;
  }>;
  woByType: {
    PM: number;
    CM: number;
  };
  woByStatus: {
    OPEN: number;
    PLANNED?: number;
    SCHEDULED?: number;
    IN_PROGRESS: number;
    COMPLETED: number;
    VERIFIED?: number;
    CLOSED: number;
    CANCELLED: number;
  };
  recentWorkOrders: Array<{
    id: string;
    workOrderCode: string;
    title: string;
    type: string;
    status: string;
    createdAt: string;
    completedAt: string | null;
    assetName: string;
    downtimeMinutes: number;
  }>;
  completionTimes: number[];
};

export type SupplierRecord = {
  id: string;
  supplierCode: string;
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  taxId?: string | null;
  bankAccount?: string | null;
  paymentTerms?: string | null;
  isActive: boolean;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PurchaseInvoiceDetailRecord = {
  id: string;
  purchaseInvoiceId: string;
  partId: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  quantityReceived: number;
  part?: PartRecord;
};

export type PurchaseInvoiceRecord = {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  invoiceDate: string;
  expectedDeliveryDate?: string | null;
  actualDeliveryDate?: string | null;
  totalAmount: string;
  status: "PENDING" | "RECEIVED" | "CONFIRMED" | "CANCELLED";
  notes?: string | null;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  supplier?: SupplierRecord;
  details?: PurchaseInvoiceDetailRecord[];
  confirmedByUser?: AuthUser | null;
};
