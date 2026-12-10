import { pathParameter } from "./validation.ts";

export interface GetVoterInput {
  showVoteUuid: string;
  userRef: string;
}

export class GetVoterRequest {
  declare private readonly validated: void;

  constructor(readonly showVoteUuid: string, readonly userRef: string) {
    pathParameter(showVoteUuid, "showVoteUuid");
    pathParameter(userRef, "userRef");
    Object.freeze(this);
  }
}
