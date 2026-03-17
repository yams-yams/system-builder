import { describe, expect, it } from "vitest";
import { resetIdCounter, uid } from "@/lib/ids.js";

describe("ids", () => {
  it("increments generated ids and can reset the counter", () => {
    resetIdCounter();

    expect(uid()).toBe("node_1");
    expect(uid()).toBe("node_2");

    resetIdCounter();

    expect(uid()).toBe("node_1");
  });
});
