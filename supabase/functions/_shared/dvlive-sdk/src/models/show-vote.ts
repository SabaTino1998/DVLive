import type { RoundResponse, ShowVoteResponse } from "../responses/show-vote.ts";
import { Choice } from "./show-vote-choice.ts";

export enum MostVotedOutcome {
  Saved = "SAVED",
  Eliminated = "ELIMINATED",
}

/** Public DTOs. Customize field names and transformations in fromResponse(). */
export class Round {
  declare readonly mostVotedOutcome?: MostVotedOutcome;

  constructor(
    readonly currentRound: number,
    readonly startDay: string,
    readonly endDay: string,
    readonly name: string,
    readonly choices: Choice[],
    mostVotedOutcome?: MostVotedOutcome,
  ) {
    if (mostVotedOutcome !== undefined) this.mostVotedOutcome = mostVotedOutcome;
  }

  static fromResponse(response: RoundResponse): Round {
    return new Round(
      response.currentRound,
      response.startDay,
      response.endDay,
      response.name,
      response.choices.map(Choice.fromResponse),
      response.mostVotedOutcome,
    );
  }
}

export class ShowVote {
  declare readonly round?: Round | null;

  constructor(
    readonly name: string,
    readonly timezone: string,
    readonly currency: string,
    readonly startDate: string,
    readonly endDate: string,
    round?: Round | null,
  ) {
    if (round !== undefined) this.round = round;
  }

  static fromResponse(response: ShowVoteResponse): ShowVote {
    return new ShowVote(
      response.name,
      response.timezone,
      response.currency,
      response.startDate,
      response.endDate,
      response.round == null ? response.round : Round.fromResponse(response.round),
    );
  }
}
