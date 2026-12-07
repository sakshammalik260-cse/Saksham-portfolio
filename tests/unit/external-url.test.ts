import { describe, expect, it } from "vitest";
import { safeExternalUrl } from "../../src/lib/external-url";

describe("safeExternalUrl", () => {
  it("accepts approved public HTTPS sources", () => {
    expect(safeExternalUrl("https://github.com/apache/beam/pull/41880")).toBe(
      "https://github.com/apache/beam/pull/41880",
    );
    expect(
      safeExternalUrl("https://www.linkedin.com/in/saksham-cse/"),
    ).not.toBeNull();
  });
  it.each([
    "javascript:alert(1)",
    "data:text/html,hello",
    "http://github.com/a",
    "https://github.com.evil.test/a",
    "https://user:secret@github.com/a",
    "https://github.com:8443/a",
    "/relative",
    "invalid",
  ])("rejects unsafe or unapproved URL %s", (value) => {
    expect(safeExternalUrl(value)).toBeNull();
  });
});
