import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasSavedBuild, loadBuild, saveBuild } from "@/lib/buildStorage.js";

function createLocalStorageMock() {
  const store = new Map();

  return {
    getItem: vi.fn((key) => (store.has(key) ? store.get(key) : null)),
    setItem: vi.fn((key, value) => {
      store.set(key, String(value));
    }),
    removeItem: vi.fn((key) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    })
  };
}

describe("buildStorage", () => {
  beforeEach(() => {
    global.localStorage = createLocalStorageMock();
  });

  it("saves and loads a build by scenario id", () => {
    const state = {
      nodes: [{ id: "n1" }],
      edges: [{ id: "e1" }],
      activeTier: 2
    };

    expect(saveBuild("url_shortener", state)).toBe(true);
    expect(loadBuild("url_shortener")).toEqual(state);
    expect(hasSavedBuild("url_shortener")).toBe(true);
  });

  it("returns null for malformed stored payloads", () => {
    localStorage.setItem("system-builder-build-url_shortener", "{bad json");

    expect(loadBuild("url_shortener")).toBeNull();
  });

  it("returns false when localStorage access throws", () => {
    global.localStorage = {
      getItem: vi.fn(() => {
        throw new Error("denied");
      }),
      setItem: vi.fn(() => {
        throw new Error("denied");
      })
    };

    expect(saveBuild("url_shortener", { nodes: [], edges: [], activeTier: 0 })).toBe(false);
    expect(loadBuild("url_shortener")).toBeNull();
    expect(hasSavedBuild("url_shortener")).toBe(false);
  });
});
