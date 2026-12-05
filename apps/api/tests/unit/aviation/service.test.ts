import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../../../src/config/database", () => ({ getPool: () => ({ query }) }));
import { getLatestAviationAggregate } from "../../../src/modules/aviation/service";

describe("aviation aggregate service", () => {
  beforeEach(() => query.mockReset());

  it("returns the newest aggregate from an active source", async () => {
    const aggregate = {
      id: "aggregate",
      cells: [{ latitude: 55, longitude: 5, count: 4 }],
      positions: [{ latitude: 51.51, longitude: -0.12 }],
    };
    query.mockResolvedValueOnce({ rows: [aggregate] });
    await expect(getLatestAviationAggregate()).resolves.toEqual({
      aggregate,
      status: "ready",
    });
    expect(query.mock.calls[0][0]).toContain("s.is_active = true");
    expect(query.mock.calls[0][0]).toContain("ORDER BY a.observed_at DESC");
  });

  it("returns null before the optional source has observations", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    await expect(getLatestAviationAggregate()).resolves.toEqual({
      aggregate: null,
      status: "no_observations",
    });
  });

  it("reports a missing optional migration explicitly", async () => {
    query.mockRejectedValueOnce({ code: "42P01" });
    await expect(getLatestAviationAggregate()).resolves.toEqual({
      aggregate: null,
      status: "migration_required",
    });
  });
});
