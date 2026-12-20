import { describe, expect, it } from "vitest";

import { GET } from "./route";

function request(query = "") {
  return GET(new Request(`http://localhost/api/usage${query}`));
}

describe("GET /api/usage", () => {
  it("returns the complete cleaned report", async () => {
    const response = request();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.summary.recordCount).toBe(240);
    expect(body.services).toHaveLength(8);
    expect(body.daily).toHaveLength(30);
    expect(body.insight.service).toBe("search");
  });

  it("filters to one service and date range", async () => {
    const response = request("?service=search&from=2026-10-10&to=2026-10-20");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.filters).toEqual({
      service: "search",
      from: "2026-10-10",
      to: "2026-10-20",
    });
    expect(body.summary.recordCount).toBe(11);
    expect(body.services).toHaveLength(1);
    expect(body.daily).toHaveLength(11);
  });

  it.each([
    ["?service=unknown", "Unknown service"],
    ["?from=2026-02-30", "valid date"],
    ["?from=2026-10-20&to=2026-10-10", "on or before"],
    ["?to=2026-11-01", "available date range"],
  ])("rejects invalid filters: %s", async (query, message) => {
    const response = request(query);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_FILTER");
    expect(body.error.message).toContain(message);
  });
});
