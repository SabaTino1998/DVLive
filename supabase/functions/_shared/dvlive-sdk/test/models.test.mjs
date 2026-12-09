import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ApiResponse, ShowVote, RoundSummary, Choice, ShowVoteChoice, EliminatedRound, ReintroducedRound,
  Voter, VoterBalance, VoterPointHistory, CreateVoterResult, CastVoteResult,
} from "@digitalvirgo/dvlive-api";
import { VoterPointHistoryResponse } from "../dist/responses/voter.js";
import { cases, show, roundSummary, choice, voter } from "./responses.fixture.mjs";

for (const [method, Model, decode] of [
  ["getShowVote", ShowVote], ["getShowVoteChoice", ShowVoteChoice], ["getVoter", Voter],
  ["getVoterPointHistory", VoterPointHistory, VoterPointHistoryResponse],
  ["createVoter", CreateVoterResult], ["castVote", CastVoteResult],
]) {
  test(`${method}: model factory selects fields without modifying the response`, () => {
    const payload = cases.find(([name]) => name === method)[3];
    const response = Object.freeze(decode ? decode.decode(payload) : { ...payload, upstreamOnly: "private" });
    const dto = Model.fromResponse(response);
    assert.ok(dto instanceof Model);
    assert.deepEqual(JSON.parse(JSON.stringify(dto)), payload);
    assert.notEqual(dto, response);
    if (!decode) assert.equal(response.upstreamOnly, "private");
  });
}

test("nested DTOs are independent of service response objects", () => {
  const response = {
    ...show,
    rounds: { currentRound: { ...roundSummary, upstreamOnly: true }, nextRound: null },
    candidates: [{ uuid: "choice", firstname: "First", lastname: "Last", status: "PRESENT", upstreamOnly: true }],
  };
  const dto = ShowVote.fromResponse(response);
  assert.ok(dto.rounds.currentRound instanceof RoundSummary);
  assert.ok(dto.candidates[0] instanceof Choice);
  assert.notEqual(dto.rounds, response.rounds);
  assert.notEqual(dto.rounds.currentRound, response.rounds.currentRound);
  assert.notEqual(dto.candidates, response.candidates);
  assert.equal(Object.hasOwn(dto.rounds.currentRound, "upstreamOnly"), false);
  assert.equal(Object.hasOwn(dto.candidates[0], "upstreamOnly"), false);
  dto.candidates[0].firstname = "Changed";
  assert.equal(response.candidates[0].firstname, "First");

  const participant = { ...choice, eliminatedRound: { uuid: "round", round: 1 }, reintroducedRound: { uuid: "round", round: 2 } };
  const mappedParticipant = ShowVoteChoice.fromResponse(participant);
  assert.ok(mappedParticipant.eliminatedRound instanceof EliminatedRound);
  assert.ok(mappedParticipant.reintroducedRound instanceof ReintroducedRound);
  assert.notEqual(mappedParticipant.eliminatedRound, participant.eliminatedRound);
  assert.notEqual(mappedParticipant.reintroducedRound, participant.reintroducedRound);
  const mappedVoter = Voter.fromResponse(voter);
  assert.ok(mappedVoter.balance instanceof VoterBalance);
  assert.notEqual(mappedVoter.balance, voter.balance);
});

test("constructors preserve absent and null fields and expose only serializable instance data", () => {
  const show = new ShowVote("Show", "Europe/Paris", "start", "end");
  assert.equal(Object.hasOwn(show, "rounds"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(show)), { name: "Show", timezone: "Europe/Paris", startDate: "start", endDate: "end" });
  assert.equal(new ShowVote("Show", "Europe/Paris", "start", "end", { currentRound: null, nextRound: null }).rounds.currentRound, null);
  const participant = new Choice("choice", "First", "Last", "PRESENT", null);
  assert.equal(participant.bio, null);
  assert.equal(Object.hasOwn(participant, "desktopPicture"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(new VoterBalance(0, 2))), { standardPoint: 0, additionalPoint: 2 });
  const response = new ApiResponse(show, 200, new Headers({ "X-Request-Id": "request" }));
  assert.ok(response instanceof ApiResponse);
  assert.equal(response.data, show);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-request-id"), "request");
});
