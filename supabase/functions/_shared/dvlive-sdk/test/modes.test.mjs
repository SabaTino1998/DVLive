import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiModes, API_MODES, parseMode, getModeCatalog } from "@digitalvirgo/dvlive-api";

test("every supported query value parses into its SDK enum member", () => {
  assert.deepEqual(Object.values(ApiModes).sort(), ["getShowVote", "getShowVoteChoice", "getVoter", "getVoterPointHistory"]);
  for (const mode of Object.values(ApiModes)) {
    assert.deepEqual(parseMode(mode), { mode, catalog: null });
  }
});

test("missing, empty and invalid modes return the complete catalog", () => {
  const catalog = getModeCatalog();
  for (const value of [null, undefined, "", " ", "unknown", "addVote", "createVoter", "castVote", "GETSHOWVOTE", "getShowVote ", "constructor", "__proto__", "toString"]) {
    assert.deepEqual(parseMode(value), { mode: null, catalog });
  }
});

test("catalog includes each mode's description, HTTP method and required parameters", () => {
  const expected = {
    [ApiModes.GetShowVote]: ["GET", ["uuid"]],
    [ApiModes.GetShowVoteChoice]: ["GET", ["uuid"]],
    [ApiModes.GetVoter]: ["GET", ["showVoteUuid", "userRef"]],
    [ApiModes.GetVoterPointHistory]: ["GET", ["showVoteUuid", "type", "page"]],
  };
  const catalog = getModeCatalog();
  assert.equal(catalog.name, "DVLive");
  assert.equal(catalog.modes, API_MODES);
  assert.equal(Object.keys(catalog.modes).length, Object.values(ApiModes).length);
  for (const [mode, [method, params]] of Object.entries(expected)) {
    const definition = catalog.modes[mode];
    assert.equal(definition.method, method);
    assert.deepEqual(definition.params, params);
    assert.match(definition.description, /^Returns /);
    assert.equal(definition.response, {
      getShowVote: "ShowVote", getShowVoteChoice: "ShowVoteChoice", getVoter: "Voter",
      getVoterPointHistory: "VoterPointHistory",
    }[mode]);
    assert.deepEqual(definition.body, []);
  }
});
