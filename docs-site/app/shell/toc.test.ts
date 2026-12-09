import { describe, expect, it } from "vitest";

import { textOf } from "./toc";

describe("toc text", () => {
  it("reads a string and a fragment", () => {
    expect(textOf("Start here")).toBe("Start here");
    expect(textOf({ props: { children: ["Start ", "here"] } })).toBe("Start here");
  });
});
