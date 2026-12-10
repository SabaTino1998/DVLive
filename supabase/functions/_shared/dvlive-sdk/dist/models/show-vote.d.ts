import type { RoundSummaryResponse, ShowVoteResponse } from "../responses/show-vote.ts";
import { Choice } from "./show-vote-choice.ts";
export declare enum MostVotedOutcome {
    Saved = "SAVED",
    Eliminated = "ELIMINATED"
}
/** Public DTOs. Customize field names and transformations in fromResponse(). */
export declare class RoundSummary {
    readonly currentRound: number;
    readonly startDay: string;
    readonly endDay: string;
    readonly name: string;
    readonly mostVotedOutcome: MostVotedOutcome;
    readonly isPaused: boolean;
    readonly openingVoteStartDate: string | null;
    constructor(currentRound: number, startDay: string, endDay: string, name: string, mostVotedOutcome: MostVotedOutcome, isPaused: boolean, openingVoteStartDate: string | null);
    static fromResponse(response: RoundSummaryResponse): RoundSummary;
}
export interface ShowVoteRounds {
    readonly currentRound: RoundSummary | null;
    readonly nextRound: RoundSummary | null;
}
export declare class ShowVote {
    readonly name: string;
    readonly timezone: string;
    readonly startDate: string;
    readonly endDate: string;
    readonly rounds?: ShowVoteRounds;
    readonly candidates?: Choice[];
    constructor(name: string, timezone: string, startDate: string, endDate: string, rounds?: ShowVoteRounds, candidates?: Choice[]);
    static fromResponse(response: ShowVoteResponse): ShowVote;
}
//# sourceMappingURL=show-vote.d.ts.map