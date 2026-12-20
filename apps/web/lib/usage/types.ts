export interface RawUsageRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
}

export interface UsageRecord extends RawUsageRecord {
  p95_ms: number | null;
  cost_usd: number | null;
}

export interface DataQualityReport {
  inputRows: number;
  outputRows: number;
  duplicateRowsRemoved: number;
  serviceLabelsRepaired: number;
  invalidCostsNullified: number;
  invalidLatenciesNullified: number;
}

export interface NormalizedUsageData {
  records: UsageRecord[];
  dataQuality: DataQualityReport;
}

export interface UsageFilters {
  service?: string;
  from?: string;
  to?: string;
}

export interface UsageSummary {
  recordCount: number;
  requests: number;
  errors: number;
  errorRate: number | null;
  costUsd: number | null;
  validCostRecords: number;
  missingCostRecords: number;
  weightedDailyP95Ms: number | null;
  validLatencyRecords: number;
  missingLatencyRecords: number;
}

export interface UsageGroupSummary extends UsageSummary {
  key: string;
}

export interface UsageInsight {
  id: "service-deterioration";
  severity: "warning";
  service: string;
  title: string;
  message: string;
  comparison: {
    baselineFrom: string;
    baselineTo: string;
    recentFrom: string;
    recentTo: string;
    errorRateChangePercent: number | null;
    weightedDailyP95ChangePercent: number | null;
  };
}

export interface UsageServiceSummary extends UsageSummary {
  service: string;
}

export interface UsageDailySummary extends UsageSummary {
  date: string;
}

export interface UsageReport {
  filters: {
    service: string | null;
    from: string;
    to: string;
  };
  availableFilters: {
    services: string[];
    dateRange: { from: string; to: string };
  };
  summary: UsageSummary;
  services: UsageServiceSummary[];
  daily: UsageDailySummary[];
  insight: UsageInsight | null;
  dataQuality: DataQualityReport;
}
