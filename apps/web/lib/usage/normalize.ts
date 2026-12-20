import type {
  NormalizedUsageData,
  RawUsageRecord,
  UsageRecord,
} from "./types";

const MISLABELLED_SERVICE = "Payments-API";
const REPAIRED_SERVICE = "web-gateway";

function recordKey(record: RawUsageRecord): string {
  return JSON.stringify([
    record.date,
    record.service,
    record.region,
    record.requests,
    record.errors,
    record.p95_ms,
    record.cost_usd,
  ]);
}

function validCost(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validLatency(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * Cleans the source rows without mutating them and returns an audit summary of
 * every repair. Duplicate detection happens before repairs so distinct source
 * records cannot accidentally collapse into one another.
 */
export function normalizeUsageData(
  input: readonly RawUsageRecord[],
): NormalizedUsageData {
  const seen = new Set<string>();
  const records: UsageRecord[] = [];
  let duplicateRowsRemoved = 0;
  let serviceLabelsRepaired = 0;
  let invalidCostsNullified = 0;
  let invalidLatenciesNullified = 0;

  for (const source of input) {
    const key = recordKey(source);

    if (seen.has(key)) {
      duplicateRowsRemoved += 1;
      continue;
    }

    seen.add(key);

    const service =
      source.service === MISLABELLED_SERVICE
        ? REPAIRED_SERVICE
        : source.service;
    const cost = validCost(source.cost_usd) ? source.cost_usd : null;
    const latency = validLatency(source.p95_ms) ? source.p95_ms : null;

    if (service !== source.service) serviceLabelsRepaired += 1;
    if (cost === null) invalidCostsNullified += 1;
    if (latency === null) invalidLatenciesNullified += 1;

    records.push({
      ...source,
      service,
      cost_usd: cost,
      p95_ms: latency,
    });
  }

  return {
    records,
    dataQuality: {
      inputRows: input.length,
      outputRows: records.length,
      duplicateRowsRemoved,
      serviceLabelsRepaired,
      invalidCostsNullified,
      invalidLatenciesNullified,
    },
  };
}
