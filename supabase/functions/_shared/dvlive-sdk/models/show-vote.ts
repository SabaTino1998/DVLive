import type { RoundSummaryResponse, ShowVoteResponse } from "../responses/show-vote.ts";
import { Choice } from "./show-vote-choice.ts";

export enum MostVotedOutcome {
  Saved = "SAVED",
  Eliminated = "ELIMINATED",
}

/** Public DTOs. Customize field names and transformations in fromResponse(). */
export class RoundSummary {
  constructor(
    readonly currentRound: number,
    readonly startDay: string,
    readonly endDay: string,
    readonly name: string,
    readonly mostVotedOutcome: MostVotedOutcome,
    readonly isPaused: boolean,
    readonly openingVoteStartDate: string | null,
  ) {}

  static fromResponse(response: RoundSummaryResponse): RoundSummary {
    return new RoundSummary(
      response.currentRound,
      response.startDay,
      response.endDay,
      response.name,
      response.mostVotedOutcome,
      response.isPaused,
      response.openingVoteStartDate,
    );
  }
}

export interface ShowVoteRounds {
  readonly currentRound: RoundSummary | null;
  readonly nextRound: RoundSummary | null;
}

export class ShowVote {
  declare readonly rounds?: ShowVoteRounds;
  declare readonly candidates?: Choice[];

  constructor(
    readonly name: string,
    readonly timezone: string,
    readonly startDate: string,
    readonly endDate: string,
    rounds?: ShowVoteRounds,
    candidates?: Choice[],
  ) {
    if (rounds !== undefined) this.rounds = rounds;
    if (candidates !== undefined) this.candidates = candidates;
  }

  static fromResponse(response: ShowVoteResponse): ShowVote {
    const rounds = response.rounds;
    return new ShowVote(
      response.name,
      response.timezone,
      response.startDate,
      response.endDate,
      rounds && {
        currentRound: rounds.currentRound && RoundSummary.fromResponse(rounds.currentRound),
        nextRound: rounds.nextRound && RoundSummary.fromResponse(rounds.nextRound),
      },
      response.candidates?.map(Choice.fromResponse),
    );
  }
}
