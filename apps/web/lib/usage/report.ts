import { usageData } from "./data";
import { findDeterioratingService } from "./insights";
import {
  aggregateUsage,
  aggregateUsageByDate,
  aggregateUsageByService,
  filterUsage,
} from "./query";
import type { UsageFilters, UsageReport } from "./types";

export function getUsageAvailability() {
  const services = [
    ...new Set(usageData.records.map((record) => record.service)),
  ].sort();
  const dates = [...new Set(usageData.records.map((record) => record.date))].sort();

  return {
    services,
    dateRange: { from: dates[0], to: dates.at(-1)! },
  };
}

export function buildUsageReport(filters: UsageFilters = {}): UsageReport {
  const availableFilters = getUsageAvailability();
  const appliedFilters = {
    service: filters.service,
    from: filters.from ?? availableFilters.dateRange.from,
    to: filters.to ?? availableFilters.dateRange.to,
  };
  const records = filterUsage(usageData.records, appliedFilters);
  const services = aggregateUsageByService(records).map(({ key, ...summary }) => ({
    service: key,
    ...summary,
  }));
  const daily = aggregateUsageByDate(records).map(({ key, ...summary }) => ({
    date: key,
    ...summary,
  }));

  return {
    filters: {
      service: appliedFilters.service ?? null,
      from: appliedFilters.from,
      to: appliedFilters.to,
    },
    availableFilters,
    summary: aggregateUsage(records),
    services,
    daily,
    insight: findDeterioratingService(records),
    dataQuality: usageData.dataQuality,
  };
}
