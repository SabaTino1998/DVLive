import { MostVotedOutcome } from "../models/show-vote.ts";
import { ChoiceResponse } from "./show-vote-choice.ts";
import { array, boolean, integer, nullable, object, string } from "./decoding.ts";

function decodeMostVotedOutcome(value: unknown, path: string): MostVotedOutcome {
  if (value !== MostVotedOutcome.Saved && value !== MostVotedOutcome.Eliminated) {
    throw new TypeError(`${path} must be SAVED or ELIMINATED.`);
  }
  return value;
}

/** Decoded DV Live wire models. Each class owns its validation. */
export class RoundResponse {
  declare mostVotedOutcome?: MostVotedOutcome;

  constructor(
    readonly currentRound: number,
    readonly startDay: string,
    readonly endDay: string,
    readonly name: string,
    readonly choices: ChoiceResponse[],
  ) {}

  static decode(value: unknown, path = "RoundResponse"): RoundResponse {
    const source = object(value, path);
    const response = new RoundResponse(
      integer(source.currentRound, `${path}.currentRound`),
      string(source.startDay, `${path}.startDay`),
      string(source.endDay, `${path}.endDay`),
      string(source.name, `${path}.name`),
      array(source.choices, ChoiceResponse.decode, `${path}.choices`),
    );
    if (source.mostVotedOutcome !== undefined) {
      response.mostVotedOutcome = decodeMostVotedOutcome(source.mostVotedOutcome, `${path}.mostVotedOutcome`);
    }
    return response;
  }
}

export class RoundSummaryResponse {
  constructor(
    readonly currentRound: number,
    readonly startDay: string,
    readonly endDay: string,
    readonly name: string,
    readonly mostVotedOutcome: MostVotedOutcome,
    readonly isPaused: boolean,
    readonly openingVoteStartDate: string | null,
  ) {}

  static decode(value: unknown, path: string): RoundSummaryResponse {
    const source = object(value, path);
    return new RoundSummaryResponse(
      integer(source.currentRound, `${path}.currentRound`),
      string(source.startDay, `${path}.startDay`),
      string(source.endDay, `${path}.endDay`),
      string(source.name, `${path}.name`),
      decodeMostVotedOutcome(source.mostVotedOutcome, `${path}.mostVotedOutcome`),
      boolean(source.isPaused, `${path}.isPaused`),
      nullable(source.openingVoteStartDate, string, `${path}.openingVoteStartDate`),
    );
  }
}

export class ShowVoteResponse {
  declare round?: RoundResponse | null;
  declare rounds?: { currentRound: RoundSummaryResponse | null; nextRound: RoundSummaryResponse | null };
  declare candidates?: ChoiceResponse[];

  constructor(
    readonly name: string,
    readonly timezone: string,
    readonly startDate: string,
    readonly endDate: string,
  ) {}

  static decode(value: unknown, path = "ShowVoteResponse"): ShowVoteResponse {
    const source = object(value, path);
    const response = new ShowVoteResponse(
      string(source.name, `${path}.name`),
      string(source.timezone, `${path}.timezone`),
      string(source.startDate, `${path}.startDate`),
      string(source.endDate, `${path}.endDate`),
    );
    if (source.round !== undefined) response.round = nullable(source.round, RoundResponse.decode, `${path}.round`);
    if (source.rounds !== undefined) {
      const rounds = object(source.rounds, `${path}.rounds`);
      response.rounds = {
        currentRound: nullable(rounds.currentRound, RoundSummaryResponse.decode, `${path}.rounds.currentRound`),
        nextRound: nullable(rounds.nextRound, RoundSummaryResponse.decode, `${path}.rounds.nextRound`),
      };
    }
    if (source.candidates !== undefined) {
      response.candidates = array(source.candidates, ChoiceResponse.decode, `${path}.candidates`);
    }
    return response;
  }
}
