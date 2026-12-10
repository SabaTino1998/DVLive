import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiService, ApiValidationError } from "@digitalvirgo/dvlive-api";
import { requestCases, cases } from "./responses.fixture.mjs";

for (const [method, [validInput], , payload] of requestCases) {
  function args(input) {
    if (method === "getShowVote" || method === "getShowVoteChoice") return [input?.uuid];
    return [input];
  }

  test(`${method}: invalid public inputs fail before credentials or HTTP calls`, async (t) => {
    const upstream = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected HTTP request"); });
    let headerCalls = 0;
    const api = new ApiService({ environment: "STAG", headers: () => { headerCalls++; return {}; } });
    for (const input of [undefined, null, [], "show", 1, false, {}]) {
      await assert.rejects(api[method](...args(input)), ApiValidationError);
    }
    for (const field of ["uuid", "showVoteUuid", "userRef"].filter((field) => field in validInput)) {
      for (const value of [undefined, null, "", " ", ".", "..", 123, {}, []]) {
        await assert.rejects(api[method](...args({ ...validInput, [field]: value })), ApiValidationError);
      }
    }
    assert.equal(headerCalls, 0);
    assert.equal(upstream.mock.callCount(), 0);
  });

  test(`${method}: plain inputs preserve caller data and send no request body`, async (t) => {
    const api = new ApiService({ environment: "STAG" });
    const publicArgs = structuredClone(cases.find(([name]) => name === method)[1]);
    const before = structuredClone(publicArgs);
    t.mock.method(globalThis, "fetch", async (_url, options) => {
      assert.equal(options.body, undefined);
      return Response.json(payload);
    });
    await api[method](...publicArgs);
    assert.deepEqual(publicArgs, before);
  });
}
