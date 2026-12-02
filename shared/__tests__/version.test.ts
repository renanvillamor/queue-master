import { compareVersions, normalizeVersion } from "../version";

describe("normalizeVersion", () => {
  it("strips v prefix and suffixes", () => {
    expect(normalizeVersion("v1.2.3")).toBe("1.2.3");
    expect(normalizeVersion("V2.0.0-beta.1")).toBe("2.0.0");
    expect(normalizeVersion(" 1.0.0+build5 ")).toBe("1.0.0");
  });
});

describe("compareVersions", () => {
  it("compares semver parts numerically", () => {
    expect(compareVersions("1.0.10", "1.0.9")).toBe(1);
    expect(compareVersions("v1.2.0", "1.10.0")).toBe(-1);
    expect(compareVersions("1.0", "1.0.0")).toBe(0);
    expect(compareVersions("v2.0.0", "1.9.9")).toBe(1);
  });
});
