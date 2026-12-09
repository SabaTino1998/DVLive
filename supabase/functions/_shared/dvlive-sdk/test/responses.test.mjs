import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ApiService, ApiResponseError, MostVotedOutcome } from "@digitalvirgo/dvlive-api";
import { ShowVoteResponse } from "../dist/responses/show-vote.js";
import { ChoiceResponse, ShowVoteChoiceResponse } from "../dist/responses/show-vote-choice.js";
import { GetVoterResponse, CreateVoterResponse, CastVoteResponse, VoterPointHistoryResponse } from "../dist/responses/voter.js";
import { cases, show, choice, voter, pointHistory } from "./responses.fixture.mjs";

const specification = JSON.parse(await readFile(new URL("../../../../../runner/openapi.json", import.meta.url), "utf8"));

test("round choice isNominated preserves booleans, permits omission and rejects other types", async (t) => {
  const participant = { uuid: "choice", firstname: "First", lastname: "Last", status: "PRESENT" };
  const payload = (fields) => ({ ...show, round: {
    currentRound: 1, startDay: "start", endDay: "end", name: "Round",
    choices: [{ ...participant, ...fields }],
  } });
  for (const fields of [{ isNominated: true }, { isNominated: false }, {}]) {
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(payload(fields))));
    const result = await new ApiService({ environment: "STAG" }).getShowVote("show");
    const decoded = JSON.parse(JSON.stringify(result.data)).round.choices[0];
    assert.deepEqual(decoded, { ...participant, ...fields });
  }
  for (const isNominated of [null, "false", 0, 1, {}, []]) {
    const invalid = payload({ isNominated });
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(invalid)));
    await assert.rejects(new ApiService({ environment: "STAG" }).getShowVote("show"), error => {
      assert.ok(error instanceof ApiResponseError);
      assert.equal(error.cause.message, "ShowVoteResponse.round.choices[0].isNominated must be a boolean.");
      return true;
    });
  }
});
test("getShowVote exposes the optional round outcome as a public enum", async (t) => {
  const round = { currentRound: 2, startDay: "start", endDay: "end", name: "Week 2", choices: [] };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ ...show, round }));
  const api = new ApiService({ environment: "STAG" });
  assert.equal(Object.hasOwn((await api.getShowVote("show")).data.round, "mostVotedOutcome"), false);

  const expectedOutcomes = [MostVotedOutcome.Saved, MostVotedOutcome.Eliminated];
  assert.deepEqual(expectedOutcomes, ["SAVED", "ELIMINATED"]);
  assert.deepEqual(specification.components.schemas.RoundResponse.properties.mostVotedOutcome.enum, expectedOutcomes);
  for (const mostVotedOutcome of expectedOutcomes) {
    fetch.mock.mockImplementation(async () => Response.json({ ...show, round: { ...round, mostVotedOutcome } }));
    assert.equal((await api.getShowVote("show")).data.round.mostVotedOutcome, mostVotedOutcome);
  }

  for (const mostVotedOutcome of ["UNKNOWN", null]) {
    fetch.mock.mockImplementation(async () => Response.json({ ...show, round: { ...round, mostVotedOutcome } }));
    await assert.rejects(api.getShowVote("show"), error => {
      assert.ok(error instanceof ApiResponseError);
      assert.match(error.cause.message, /ShowVoteResponse\.round\.mostVotedOutcome/);
      return true;
    });
  }
});
test("getShowVote decodes both round summaries and top-level candidates alongside the legacy round", async (t) => {
  const participant = { uuid: "choice", firstname: "First", lastname: "Last", status: "PRESENT", isNominated: false };
  const nextRound = {
    currentRound: 7, startDay: "2027-01-18T08:00:00+02:00", endDay: "2027-01-21T23:59:00+02:00",
    name: "Round 7", mostVotedOutcome: "SAVED", isPaused: false, openingVoteStartDate: null,
  };
  const round = { currentRound: 6, startDay: "start", endDay: "end", name: "Round 6", choices: [participant] };
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(show));
  const api = new ApiService({ environment: "STAG" });

  for (const payload of [
    { ...show, rounds: { currentRound: null, nextRound }, candidates: [participant] },
    { ...show, round, rounds: {
      currentRound: { ...nextRound, currentRound: 6, name: "Round 6", isPaused: true, openingVoteStartDate: "2027-01-15T08:00:00+02:00" },
      nextRound: null,
    }, candidates: [participant] },
    { ...show, rounds: { currentRound: null, nextRound: null }, candidates: [] },
    show,
  ]) {
    fetch.mock.mockImplementation(async () => Response.json(payload));
    assert.deepEqual(JSON.parse(JSON.stringify((await api.getShowVote("show")).data)), payload);
  }

  assert.throws(() => ShowVoteResponse.decode({
    ...show, rounds: { currentRound: null, nextRound: { ...nextRound, isPaused: "false" } },
  }), { message: "ShowVoteResponse.rounds.nextRound.isPaused must be a boolean." });
  assert.throws(() => ShowVoteResponse.decode({
    ...show, candidates: [{ ...participant, isNominated: null }],
  }), { message: "ShowVoteResponse.candidates[0].isNominated must be a boolean." });
});

test("getVoterPointHistory: decoder maps optional buckets and validates history items", () => {
  const decoded = VoterPointHistoryResponse.decode(pointHistory);
  assert.ok(decoded instanceof VoterPointHistoryResponse);
  assert.deepEqual(JSON.parse(JSON.stringify(decoded)), pointHistory);
  assert.throws(() => VoterPointHistoryResponse.decode(null), TypeError);
  assert.throws(() => VoterPointHistoryResponse.decode({
    additional: [{ point: "five", createdAt: "2026-01-01T00:00:00Z" }],
  }), TypeError);
});

const endpoints = [
  ["getShowVote", ShowVoteResponse, "ShowVoteResponse"],
  ["getShowVoteChoice", ShowVoteChoiceResponse, "ShowVoteChoiceResponse"],
  ["getVoter", GetVoterResponse, "GetVoterResponse"],
  ["createVoter", CreateVoterResponse, "OperationResult"],
  ["castVote", CastVoteResponse, "OperationResult"],
];

for (const [method, ResponseType, schemaName] of endpoints) {
  const decode = ResponseType.decode;
  const [, args, , payload] = cases.find(([name]) => name === method);
  const schema = specification.components.schemas[schemaName];
  const fields = [...schema.required, ...(["castVote"].includes(method) ? ["nbVoteRemaining"] : [])];

  test(`${method}: decoder enforces every required field from the OpenAPI contract`, () => {
    const decoded = decode({ ...payload, upstreamOnly: true });
    assert.ok(decoded instanceof ResponseType);
    assert.deepEqual(JSON.parse(JSON.stringify(decoded)), payload);
    assert.equal(Object.hasOwn(decoded, "upstreamOnly"), false);
    for (const field of fields) {
      const absent = { ...payload };
      delete absent[field];
      assert.throws(() => decode(absent), { name: "TypeError" }, `Missing ${field}`);
      const type = schema.properties[field]?.type ?? "integer";
      const wrongValues = type === "string" ? [null, 12, false, {}, []]
        : type === "integer" ? [null, "1", 1.5, NaN, Infinity, false, {}]
        : type === "boolean" ? [null, "false", 0, 1, {}, []]
        : [null, "object", [], false];
      for (const value of wrongValues) {
        assert.throws(() => decode({ ...payload, [field]: value }), { name: "TypeError" }, `Invalid ${field}`);
      }
    }
    for (const value of [undefined, null, [], "text", 1, false]) assert.throws(() => decode(value), TypeError);
  });

  test(`${method}: decoding failures retain the original body, status, headers and field diagnostic`, async (t) => {
    const invalid = { ...payload };
    delete invalid[fields[0]];
    const text = JSON.stringify(invalid);
    const upstream = t.mock.method(globalThis, "fetch", async () => new Response(text, {
      status: 200, headers: { "X-Request-Id": "invalid-response" },
    }));
    await assert.rejects(new ApiService({ environment: "STAG" })[method](...args), (error) => {
      assert.ok(error instanceof ApiResponseError);
      assert.equal(error.status, 200);
      assert.equal(error.bodyText, text);
      assert.equal(error.headers.get("x-request-id"), "invalid-response");
      assert.ok(error.cause instanceof TypeError);
      assert.ok(error.cause.message.includes(fields[0]));
      return true;
    });
    assert.equal(upstream.mock.callCount(), 1);
  });
}

test("decoders validate nested objects, optional fields, arrays and enum values", () => {
  const round = { currentRound: 1, startDay: "start", endDay: "end", name: "Round", choices: [{ uuid: "choice", firstname: "First", lastname: "Last", status: "PRESENT" }] };
  for (const invalidRound of [false, [], {}, { ...round, choices: null }, { ...round, choices: [null] },
    { ...round, choices: [{ uuid: "choice", firstname: "First" }] }, { ...round, currentRound: "1" }]) {
    assert.throws(() => ShowVoteResponse.decode({ ...show, round: invalidRound }), TypeError);
  }
  for (const field of ["bio", "desktopPicture", "mobilePicture"]) {
    assert.throws(() => ShowVoteChoiceResponse.decode({ ...choice, [field]: 1 }), TypeError);
    assert.equal(ShowVoteChoiceResponse.decode({ ...choice, [field]: null })[field], null);
    assert.equal(ShowVoteChoiceResponse.decode({ ...choice, [field]: "" })[field], "");
  }
  for (const field of ["eliminatedRound", "reintroducedRound"]) {
    for (const value of [[], {}, { uuid: "round", round: "1" }, { uuid: null, round: 1 }]) {
      assert.throws(() => ShowVoteChoiceResponse.decode({ ...choice, [field]: value }), TypeError);
    }
    assert.equal(ShowVoteChoiceResponse.decode({ ...choice, [field]: null })[field], null);
  }
  for (const field of ["email", "phone"]) {
    assert.throws(() => GetVoterResponse.decode({ ...voter, [field]: false }), TypeError);
    assert.equal(GetVoterResponse.decode({ ...voter, [field]: null })[field], null);
  }
  for (const field of ["standardPoint", "additionalPoint", "purchasedPoint"]) {
    for (const value of [null, "1", 0.5]) {
      assert.throws(() => GetVoterResponse.decode({ ...voter, balance: { [field]: value } }), TypeError);
    }
  }
  for (const value of ["UNKNOWN", "clean", null, 1]) {
    assert.throws(() => GetVoterResponse.decode({ ...voter, userFraudStatus: value }), TypeError);
  }
  for (const value of ["CLEAN", "SUSPICIOUS", "BLOCKED", "VERIFIED"]) {
    assert.equal(GetVoterResponse.decode({ ...voter, userFraudStatus: value }).userFraudStatus, value);
  }
  for (const ResponseType of [CreateVoterResponse, CastVoteResponse]) {
    const decode = ResponseType.decode;
    for (const status of ["error", "SUCCESS", null]) {
      assert.throws(() => decode({ status, code: 201, message: "Recorded", nbVoteRemaining: 0 }), TypeError);
    }
  }
});

test("nested decoding errors identify the full field path", () => {
  assert.throws(() => ShowVoteResponse.decode({ ...show, round: {
    currentRound: 1, startDay: "start", endDay: "end", name: "Round", choices: [{ uuid: 123 }],
  } }), { message: "ShowVoteResponse.round.choices[0].uuid must be a string." });
});

test("round choice status accepts only EVICTED and PRESENT and reaches public DTOs", async (t) => {
  const participant = { uuid: "choice", firstname: "First", lastname: "Last" };
  for (const status of ["EVICTED", "PRESENT"]) {
    assert.equal(ChoiceResponse.decode({ ...participant, status }).status, status);
    const payload = { ...show, round: {
      currentRound: 1, startDay: "start", endDay: "end", name: "Round",
      choices: [{ ...participant, status }],
    } };
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(payload)));
    const response = await new ApiService({ environment: "STAG" }).getShowVote("show");
    assert.equal(response.data.round.choices[0].status, status);
  }
  for (const status of [undefined, null, "ACTIVE", "present", "", 1]) {
    assert.throws(() => ShowVoteResponse.decode({ ...show, round: {
      currentRound: 1, startDay: "start", endDay: "end", name: "Round",
      choices: [{ ...participant, status }],
    } }), { message: "ShowVoteResponse.round.choices[0].status must be EVICTED or PRESENT." });
  }
});

test("getShowVoteChoice preserves all participant fields including required isNominated", async t => {
  const participant = {
    uuid: "22222222-2222-4222-8222-222222222201",
    showVoteUuid: "11111111-1111-4111-8111-111111111101",
    firstname: "Camille", lastname: "Laurent", status: "PRESENT", order: 2,
    isNominated: true,
    bio: "Singer-songwriter from Lyon. Finalist of the 2025 open stage.",
    desktopPicture: "https://attachments.example.com/candidate/image?signature=test",
    mobilePicture: null, eliminatedRound: null, reintroducedRound: null,
  };
  for (const fields of [{ isNominated: true }, { isNominated: false }]) {
    const payload = { ...participant, ...fields };
    t.mock.method(globalThis, "fetch", async () => Response.json(payload));
    const result = await new ApiService({ environment: "DEV" }).getShowVoteChoice(participant.uuid);
    assert.deepEqual(JSON.parse(JSON.stringify(result.data)), payload);
    assert.equal(result.data.isNominated, fields.isNominated);
  }
  for (const isNominated of [null, "false", 0, 1, {}, []]) {
    t.mock.method(globalThis, "fetch", async () => Response.json({ ...participant, isNominated }));
    await assert.rejects(new ApiService({ environment: "DEV" }).getShowVoteChoice(participant.uuid), error => {
      assert.ok(error instanceof ApiResponseError);
      assert.equal(error.cause.message, "ShowVoteChoiceResponse.isNominated must be a boolean.");
      return true;
    });
  }
});
