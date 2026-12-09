import { describe, expect, it } from "vitest";

import { httpsRedirectUrl } from "./https-redirect";

describe("https redirect", () => {
  it("redirects cleartext public hosts and skips loopback", () => {
    expect(httpsRedirectUrl("http://docs.ipsoplatform.io/tutorials/quickstart")).toBe("https://docs.ipsoplatform.io/tutorials/quickstart");
    expect(httpsRedirectUrl("https://docs.ipsoplatform.io/")).toBeNull();
    expect(httpsRedirectUrl("http://127.0.0.1:8787/")).toBeNull();
    expect(httpsRedirectUrl("http://localhost:8787/")).toBeNull();
  });
});
