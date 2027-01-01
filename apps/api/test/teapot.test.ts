import { describe, expect, it } from "bun:test";
import { treaty } from "@elysia/eden";

import { app } from "../src/app";

const api = treaty(app);

describe("Elysia", () => {
  it("returns a response", async () => {
    const { error } = await api.teapot.get();
    if (!error) return new Error("something went wrong");

    expect(error.status).toBe(418);
    expect(error.value).toBe("I am a teapot");
  });
});
