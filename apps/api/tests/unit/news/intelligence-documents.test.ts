import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../../../src/config/database", () => ({ getPool: () => ({ query }) }));
import { listDocuments } from "../../../src/modules/intelligence/service";

describe("intelligence document source filter", () => {
  beforeEach(() => {
    query.mockReset();
    query.mockResolvedValueOnce({ rows: [{ id: "document" }] });
    query.mockResolvedValueOnce({ rows: [{ count: "1" }] });
  });

  it("uses the same stable source filter for rows and total", async () => {
    expect(await listDocuments(5, 0, undefined, "cisa-kev")).toEqual({
      items: [{ id: "document" }],
      total: 1,
    });
    expect(query.mock.calls[0][0]).toContain("s.stable_id = $4");
    expect(query.mock.calls[0][1]).toEqual([5, 0, null, "cisa-kev"]);
    expect(query.mock.calls[1][0]).toContain("s.stable_id = $2");
    expect(query.mock.calls[1][1]).toEqual([null, "cisa-kev"]);
  });
});
