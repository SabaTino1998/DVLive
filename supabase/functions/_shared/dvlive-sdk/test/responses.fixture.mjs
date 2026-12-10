import { GetShowVoteRequest } from "../dist/requests/show-vote.js";
import { GetShowVoteChoiceRequest } from "../dist/requests/show-vote-choice.js";
import { GetVoterRequest, GetVoterPointHistoryRequest } from "../dist/requests/voter.js";

export function makeRequest(method, fields) {
  switch (method) {
    case "getShowVote": return new GetShowVoteRequest(fields.uuid);
    case "getShowVoteChoice": return new GetShowVoteChoiceRequest(fields.uuid);
    case "getVoter": return new GetVoterRequest(fields.showVoteUuid, fields.userRef);
    case "getVoterPointHistory": return new GetVoterPointHistoryRequest(
      fields.showVoteUuid, fields.userRef, fields.type, fields.page,
    );
    default: throw new Error("Unknown method");
  }
}

export const show = {
  name: "Show",
  timezone: "Europe/Paris",
  startDate: "2026-09-01T18:00:00+02:00",
  endDate: "2099-12-31T23:59:59+01:00",
};
export const roundSummary = {
  currentRound: 7, startDay: "2027-01-18T08:00:00+02:00", endDay: "2027-01-21T23:59:00+02:00",
  name: "Round 7", mostVotedOutcome: "SAVED", isPaused: false, openingVoteStartDate: null,
};
export const choice = { uuid: "choice", showVoteUuid: "show", firstname: "First", lastname: "Last", status: "ACTIVE", order: 1, isNominated: true, bio: null };
export const voter = { uniqRef: "a/b", remainingPoints: 3, userFraudStatus: "CLEAN", balance: { standardPoint: 3 } };
export const pointHistory = {
  additional: [{ point: 5, createdAt: "2026-01-01T00:00:00Z", type: "VIDEO" }],
  purchased: [],
};
const rawCases = [
  ["getShowVote", [{ uuid: "a/b" }], "/show-vote/a%2Fb", show],
  ["getShowVoteChoice", [{ uuid: "choice" }], "/show-vote-choice/choice", choice],
  ["getVoter", [{ showVoteUuid: "show", userRef: "a/b ?#" }], "/show-vote/show/voter/a%2Fb%20%3F%23", voter],
  ["getVoterPointHistory", [{ showVoteUuid: "show", userRef: "a/b ?#", type: "additional", page: 2 }], "/show-vote/show/voter/a%2Fb%20%3F%23/point-history?type=additional&page=2", pointHistory],
];

export const requestCases = rawCases;
export const cases = rawCases.map(([method, [input], path, payload]) => {
  const args = "uuid" in input ? [input.uuid] : [input];
  return [method, args, path, payload];
});
