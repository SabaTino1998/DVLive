import { ApiValidationError } from "../ApiErrors.ts";
import { pathParameter, positiveInteger } from "./validation.ts";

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

export class GetVoterRequest {
  declare private readonly validated: void;

  constructor(readonly showVoteUuid: string, readonly userRef: string) {
    pathParameter(showVoteUuid, "showVoteUuid");
    pathParameter(userRef, "userRef");
    Object.freeze(this);
  }
}

const POINT_HISTORY_TYPES = new Set<VoterPointHistoryType>(["additional", "purchase"]);

export class GetVoterPointHistoryRequest {
  declare private readonly validated: void;

  declare readonly type?: VoterPointHistoryType;

  constructor(
    readonly showVoteUuid: string,
    readonly userRef: string,
    type?: string,
    readonly page?: number,
  ) {
    pathParameter(showVoteUuid, "showVoteUuid");
    pathParameter(userRef, "userRef");
    if (type !== undefined) {
      if (typeof type !== "string" || !POINT_HISTORY_TYPES.has(type as VoterPointHistoryType)) {
        throw new ApiValidationError("type must be additional or purchase.");
      }
      this.type = type as VoterPointHistoryType;
    }
    if (page !== undefined) positiveInteger(page, "page");
    Object.freeze(this);
  }
}
