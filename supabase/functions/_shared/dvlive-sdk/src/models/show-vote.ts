import type { RoundResponse, RoundSummaryResponse, ShowVoteResponse } from "../responses/show-vote.ts";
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
  declare readonly round?: Round | null;
  declare readonly rounds?: ShowVoteRounds;
  declare readonly candidates?: Choice[];

  constructor(
    readonly name: string,
    readonly timezone: string,
    readonly startDate: string,
    readonly endDate: string,
    round?: Round | null,
    rounds?: ShowVoteRounds,
    candidates?: Choice[],
  ) {
    if (round !== undefined) this.round = round;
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
      response.round == null ? response.round : Round.fromResponse(response.round),
      rounds && {
        currentRound: rounds.currentRound && RoundSummary.fromResponse(rounds.currentRound),
        nextRound: rounds.nextRound && RoundSummary.fromResponse(rounds.nextRound),
      },
      response.candidates?.map(Choice.fromResponse),
    );
  }
}
