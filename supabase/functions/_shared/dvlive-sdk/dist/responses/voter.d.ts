export type UserFraudStatusResponse = "CLEAN" | "SUSPICIOUS" | "BLOCKED" | "VERIFIED";
/** Decoded DV Live wire models. Each class owns its validation. */
export declare class VoterBalanceResponse {
    standardPoint?: number;
    additionalPoint?: number;
    purchasedPoint?: number;
    static decode(value: unknown, path?: string): VoterBalanceResponse;
}
export declare class GetVoterResponse {
    readonly uniqRef: string;
    readonly remainingPoints: number;
    readonly userFraudStatus: UserFraudStatusResponse;
    readonly balance: VoterBalanceResponse;
    email?: string | null;
    phone?: string | null;
    constructor(uniqRef: string, remainingPoints: number, userFraudStatus: UserFraudStatusResponse, balance: VoterBalanceResponse);
    static decode(value: unknown, path?: string): GetVoterResponse;
}
export declare class VoterPointHistoryItemResponse {
    readonly point: number;
    readonly createdAt: string;
    type?: string | null;
    constructor(point: number, createdAt: string);
    static decode(value: unknown, path?: string): VoterPointHistoryItemResponse;
}
export declare class VoterPointHistoryResponse {
    additional?: readonly VoterPointHistoryItemResponse[];
    purchased?: readonly VoterPointHistoryItemResponse[];
    static decode(value: unknown, path?: string): VoterPointHistoryResponse;
}
//# sourceMappingURL=voter.d.ts.map