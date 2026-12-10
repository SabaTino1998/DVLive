import type { GetVoterResponse, VoterBalanceResponse, VoterPointHistoryItemResponse, VoterPointHistoryResponse } from "../responses/voter.ts";
export type UserFraudStatus = "CLEAN" | "SUSPICIOUS" | "BLOCKED" | "VERIFIED";
/** Public DTOs. Customize field names and transformations in fromResponse(). */
export declare class VoterBalance {
    readonly standardPoint?: number;
    readonly additionalPoint?: number;
    readonly purchasedPoint?: number;
    constructor(standardPoint?: number, additionalPoint?: number, purchasedPoint?: number);
    static fromResponse(response: VoterBalanceResponse): VoterBalance;
}
export declare class VoterPointHistoryItem {
    readonly point: number;
    readonly createdAt: string;
    readonly type?: string | null;
    constructor(point: number, createdAt: string, type?: string | null);
    static fromResponse(response: VoterPointHistoryItemResponse): VoterPointHistoryItem;
}
export declare class VoterPointHistory {
    readonly additional?: readonly VoterPointHistoryItem[];
    readonly purchased?: readonly VoterPointHistoryItem[];
    constructor(additional?: readonly VoterPointHistoryItem[], purchased?: readonly VoterPointHistoryItem[]);
    static fromResponse(response: VoterPointHistoryResponse): VoterPointHistory;
}
export declare class Voter {
    readonly uniqRef: string;
    readonly remainingPoints: number;
    readonly userFraudStatus: UserFraudStatus;
    readonly balance: VoterBalance;
    readonly email?: string | null;
    readonly phone?: string | null;
    constructor(uniqRef: string, remainingPoints: number, userFraudStatus: UserFraudStatus, balance: VoterBalance, email?: string | null, phone?: string | null);
    static fromResponse(response: GetVoterResponse): Voter;
}
//# sourceMappingURL=voter.d.ts.map