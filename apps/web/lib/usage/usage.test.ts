import { describe, expect, it } from "vitest";

import { usageData } from "./data";
import { findDeterioratingService } from "./insights";
import { normalizeUsageData } from "./normalize";
import { aggregateUsage, filterUsage } from "./query";
import type { RawUsageRecord, UsageRecord } from "./types";

function rawRecord(
  overrides: Partial<RawUsageRecord> = {},
): RawUsageRecord {
  return {
    date: "2026-10-01",
    service: "auth-api",
    region: "ap-south-1",
    requests: 100,
    errors: 1,
    p95_ms: 100,
    cost_usd: 10,
    ...overrides,
  };
}

describe("normalizeUsageData", () => {
  it("removes exact duplicates, repairs the service label, and nulls invalid values", () => {
    const source = rawRecord({
      service: "Payments-API",
      p95_ms: null,
      cost_usd: -10,
    });
    const input = [source, { ...source }];

    const result = normalizeUsageData(input);

    expect(result.records).toEqual([
      expect.objectContaining({
        service: "web-gateway",
        p95_ms: null,
        cost_usd: null,
      }),
    ]);
    expect(result.dataQuality).toEqual({
      inputRows: 2,
      outputRows: 1,
      duplicateRowsRemoved: 1,
      serviceLabelsRepaired: 1,
      invalidCostsNullified: 1,
      invalidLatenciesNullified: 1,
    });
    expect(source.service).toBe("Payments-API");
    expect(source.cost_usd).toBe(-10);
  });

  it("produces the expected audit totals for the supplied dataset", () => {
    expect(usageData.records).toHaveLength(240);
    expect(usageData.dataQuality).toEqual({
      inputRows: 241,
      outputRows: 240,
      duplicateRowsRemoved: 1,
      serviceLabelsRepaired: 1,
      invalidCostsNullified: 1,
      invalidLatenciesNullified: 2,
    });
    expect(usageData.records.some((row) => row.service === "Payments-API")).toBe(false);
  });
});

describe("usage queries", () => {
  it("weights latency by requests and excludes missing values from their metrics", () => {
    const records: UsageRecord[] = [
      rawRecord({ requests: 100, errors: 2, p95_ms: 100, cost_usd: 10 }),
      rawRecord({ date: "2026-10-02", requests: 300, errors: 3, p95_ms: 300, cost_usd: null }),
      rawRecord({ date: "2026-10-03", requests: 100, errors: 0, p95_ms: null, cost_usd: 20 }),
    ];

    const summary = aggregateUsage(records);

    expect(summary.requests).toBe(500);
    expect(summary.errors).toBe(5);
    expect(summary.errorRate).toBe(0.01);
    expect(summary.weightedDailyP95Ms).toBe(250);
    expect(summary.validLatencyRecords).toBe(2);
    expect(summary.missingLatencyRecords).toBe(1);
    expect(summary.costUsd).toBe(30);
    expect(summary.validCostRecords).toBe(2);
    expect(summary.missingCostRecords).toBe(1);
  });

  it("applies service and inclusive date filters together", () => {
    const records: UsageRecord[] = [
      rawRecord({ date: "2026-10-01" }),
      rawRecord({ date: "2026-10-02" }),
      rawRecord({ date: "2026-10-03" }),
      rawRecord({ date: "2026-10-02", service: "search" }),
    ];

    expect(
      filterUsage(records, {
        service: "auth-api",
        from: "2026-10-02",
        to: "2026-10-03",
      }).map((row) => row.date),
    ).toEqual(["2026-10-02", "2026-10-03"]);
  });
});

describe("findDeterioratingService", () => {
  it("identifies search as the strongest worsening service", () => {
    const insight = findDeterioratingService(usageData.records);

    expect(insight).not.toBeNull();
    expect(insight?.service).toBe("search");
    expect(insight?.comparison.errorRateChangePercent).toBeCloseTo(329.3, 1);
    expect(insight?.comparison.weightedDailyP95ChangePercent).toBeCloseTo(362.8, 1);
  });
});
