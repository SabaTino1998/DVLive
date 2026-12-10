import { ApiValidationError } from "../ApiErrors.js";
import { pathParameter, positiveInteger } from "./validation.js";
export class GetVoterRequest {
    showVoteUuid;
    userRef;
    constructor(showVoteUuid, userRef) {
        this.showVoteUuid = showVoteUuid;
        this.userRef = userRef;
        pathParameter(showVoteUuid, "showVoteUuid");
        pathParameter(userRef, "userRef");
        Object.freeze(this);
    }
}
const POINT_HISTORY_TYPES = new Set(["additional", "purchase"]);
export class GetVoterPointHistoryRequest {
    showVoteUuid;
    userRef;
    page;
    constructor(showVoteUuid, userRef, type, page) {
        this.showVoteUuid = showVoteUuid;
        this.userRef = userRef;
        this.page = page;
        pathParameter(showVoteUuid, "showVoteUuid");
        pathParameter(userRef, "userRef");
        if (type !== undefined) {
            if (typeof type !== "string" || !POINT_HISTORY_TYPES.has(type)) {
                throw new ApiValidationError("type must be additional or purchase.");
            }
            this.type = type;
        }
        if (page !== undefined)
            positiveInteger(page, "page");
        Object.freeze(this);
    }
}
//# sourceMappingURL=voter.js.map