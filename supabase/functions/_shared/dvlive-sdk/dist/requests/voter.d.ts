export interface GetVoterInput {
    showVoteUuid: string;
    userRef: string;
}
export type VoterPointHistoryType = "additional" | "purchase";
export interface GetVoterPointHistoryInput {
    showVoteUuid: string;
    userRef: string;
    /** When set, must be `additional` or `purchase`. */
    type?: string;
    page?: number;
}
export declare class GetVoterRequest {
    readonly showVoteUuid: string;
    readonly userRef: string;
    private readonly validated;
    constructor(showVoteUuid: string, userRef: string);
}
export declare class GetVoterPointHistoryRequest {
    readonly showVoteUuid: string;
    readonly userRef: string;
    readonly page?: number | undefined;
    private readonly validated;
    readonly type?: VoterPointHistoryType;
    constructor(showVoteUuid: string, userRef: string, type?: string, page?: number | undefined);
}
//# sourceMappingURL=voter.d.ts.map