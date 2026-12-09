import type { ShowVote } from "./show-vote.ts";
import type { ShowVoteChoice } from "./show-vote-choice.ts";
import type { Voter, VoterPointHistory, CreateVoterResult, CastVoteResult } from "./voter.ts";
/** Public data returned by any supported SDK operation. */
export type ApiResult = ShowVote | ShowVoteChoice | Voter | VoterPointHistory | CreateVoterResult | CastVoteResult;
//# sourceMappingURL=api-result.d.ts.map