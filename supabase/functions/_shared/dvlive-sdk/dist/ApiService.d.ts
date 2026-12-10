import { ApiResponse } from "./models/api-response.ts";
import { ShowVote } from "./models/show-vote.ts";
import { ShowVoteChoice } from "./models/show-vote-choice.ts";
import { Voter, VoterPointHistory } from "./models/voter.ts";
import type { GetVoterInput, GetVoterPointHistoryInput } from "./requests/voter.ts";
export interface ApiServiceConfig {
    environment: string | undefined;
    /** INT uses internal hosts; PROD (default) uses external hosts. */
    mode?: string;
    headers?: Record<string, string> | (() => Record<string, string>);
    timeoutMs?: number;
    /** Accepts TRUE/FALSE environment strings or booleans. Defaults to false. */
    logEnable?: boolean | string;
    /** WARNING (default), INFO or DEBUG. Applied only when logging is enabled. */
    logLevel?: string;
}
export declare class ApiService {
    private readonly url;
    private readonly extraHeaders;
    private readonly timeoutMs;
    private readonly logger;
    constructor(config: ApiServiceConfig);
    getShowVote(uuid: string): Promise<ApiResponse<ShowVote>>;
    getShowVoteChoice(uuid: string): Promise<ApiResponse<ShowVoteChoice>>;
    getVoter(input: GetVoterInput): Promise<ApiResponse<Voter>>;
    getVoterPointHistory(input: GetVoterPointHistoryInput): Promise<ApiResponse<VoterPointHistory>>;
    private voterPath;
    private request;
}
//# sourceMappingURL=ApiService.d.ts.map