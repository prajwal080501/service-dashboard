import type {
  UsageFilters,
  UsageGroupSummary,
  UsageRecord,
  UsageSummary,
} from "./types";

/** Applies inclusive ISO-date and exact service filters to normalized rows. */
export function filterUsage(
  records: readonly UsageRecord[],
  filters: UsageFilters = {},
): UsageRecord[] {
  return records.filter((record) => {
    if (filters.service && record.service !== filters.service) return false;
    if (filters.from && record.date < filters.from) return false;
    if (filters.to && record.date > filters.to) return false;
    return true;
  });
}

/**
 * Aggregates additive metrics and reports data coverage. Since daily p95 values
 * cannot be combined into a true period p95, latency is explicitly returned as
 * a request-weighted mean of the available daily p95 measurements.
 */
export function aggregateUsage(
  records: readonly UsageRecord[],
): UsageSummary {
  let requests = 0;
  let errors = 0;
  let costUsd = 0;
  let validCostRecords = 0;
  let weightedLatencyTotal = 0;
  let latencyWeight = 0;
  let validLatencyRecords = 0;

  for (const record of records) {
    requests += record.requests;
    errors += record.errors;

    if (record.cost_usd !== null) {
      costUsd += record.cost_usd;
      validCostRecords += 1;
    }

    if (record.p95_ms !== null && record.requests > 0) {
      weightedLatencyTotal += record.p95_ms * record.requests;
      latencyWeight += record.requests;
      validLatencyRecords += 1;
    }
  }

  return {
    recordCount: records.length,
    requests,
    errors,
    errorRate: requests > 0 ? errors / requests : null,
    costUsd: validCostRecords > 0 ? costUsd : null,
    validCostRecords,
    missingCostRecords: records.length - validCostRecords,
    weightedDailyP95Ms:
      latencyWeight > 0 ? weightedLatencyTotal / latencyWeight : null,
    validLatencyRecords,
    missingLatencyRecords: records.length - validLatencyRecords,
  };
}

function aggregateGroups(
  records: readonly UsageRecord[],
  keyFor: (record: UsageRecord) => string,
): UsageGroupSummary[] {
  const groups = new Map<string, UsageRecord[]>();

  for (const record of records) {
    const key = keyFor(record);
    const group = groups.get(key);

    if (group) group.push(record);
    else groups.set(key, [record]);
  }

  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, group]) => ({ key, ...aggregateUsage(group) }));
}

export function aggregateUsageByService(
  records: readonly UsageRecord[],
): UsageGroupSummary[] {
  return aggregateGroups(records, (record) => record.service);
}

export function aggregateUsageByDate(
  records: readonly UsageRecord[],
): UsageGroupSummary[] {
  return aggregateGroups(records, (record) => record.date);
}
