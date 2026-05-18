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
};

export type PaginatedResponse<T> = {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
