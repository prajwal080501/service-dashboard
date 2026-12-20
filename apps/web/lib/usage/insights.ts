import { aggregateUsage } from "./query";
import type { UsageInsight, UsageRecord } from "./types";

const COMPARISON_DAYS = 7;
const MATERIAL_CHANGE_PERCENT = 25;

function percentChange(
  baseline: number | null,
  recent: number | null,
): number | null {
  if (baseline === null || recent === null || baseline <= 0) return null;
  return ((recent - baseline) / baseline) * 100;
}

function rounded(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10) / 10;
}

function describeChange(metric: string, change: number | null): string | null {
  if (change === null) return null;
  const direction = change >= 0 ? "higher" : "lower";
  return `${metric} is ${Math.abs(change)}% ${direction}`;
}

/**
 * Finds the service with the strongest material deterioration by comparing the
 * first and last seven complete dates in the filtered data.
 */
export function findDeterioratingService(
  records: readonly UsageRecord[],
): UsageInsight | null {
  const dates = [...new Set(records.map((record) => record.date))].sort();

  if (dates.length < COMPARISON_DAYS * 2) return null;

  const baselineDates = dates.slice(0, COMPARISON_DAYS);
  const recentDates = dates.slice(-COMPARISON_DAYS);
  const baselineSet = new Set(baselineDates);
  const recentSet = new Set(recentDates);
  const services = [...new Set(records.map((record) => record.service))];

  let strongest:
    | {
        service: string;
        errorChange: number | null;
        latencyChange: number | null;
        score: number;
      }
    | undefined;

  for (const service of services) {
    const serviceRows = records.filter((record) => record.service === service);
    const baseline = aggregateUsage(
      serviceRows.filter((record) => baselineSet.has(record.date)),
    );
    const recent = aggregateUsage(
      serviceRows.filter((record) => recentSet.has(record.date)),
    );

    const errorChange = percentChange(baseline.errorRate, recent.errorRate);
    const latencyChange = percentChange(
      baseline.weightedDailyP95Ms,
      recent.weightedDailyP95Ms,
    );
    const material =
      (errorChange ?? 0) >= MATERIAL_CHANGE_PERCENT ||
      (latencyChange ?? 0) >= MATERIAL_CHANGE_PERCENT;

    if (!material) continue;

    const score = Math.max(errorChange ?? 0, 0) + Math.max(latencyChange ?? 0, 0);

    if (!strongest || score > strongest.score) {
      strongest = { service, errorChange, latencyChange, score };
    }
  }

  if (!strongest) return null;

  const errorChange = rounded(strongest.errorChange);
  const latencyChange = rounded(strongest.latencyChange);
  const changes = [
    describeChange("error rate", errorChange),
    describeChange("weighted daily p95", latencyChange),
  ].filter((change): change is string => change !== null);

  return {
    id: "service-deterioration",
    severity: "warning",
    service: strongest.service,
    title: `${strongest.service} is getting worse`,
    message: `Compared with the first seven days, ${changes.join(" and ")} in the latest seven days.`,
    comparison: {
      baselineFrom: baselineDates[0],
      baselineTo: baselineDates.at(-1)!,
      recentFrom: recentDates[0],
      recentTo: recentDates.at(-1)!,
      errorRateChangePercent: errorChange,
      weightedDailyP95ChangePercent: latencyChange,
    },
  };
}
