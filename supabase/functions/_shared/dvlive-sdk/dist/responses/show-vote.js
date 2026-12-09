import { MostVotedOutcome } from "../models/show-vote.js";
import { ChoiceResponse } from "./show-vote-choice.js";
import { array, boolean, integer, nullable, object, string } from "./decoding.js";
function decodeMostVotedOutcome(value, path) {
    if (value !== MostVotedOutcome.Saved && value !== MostVotedOutcome.Eliminated) {
        throw new TypeError(`${path} must be SAVED or ELIMINATED.`);
    }
    return value;
}
/** Decoded DV Live wire models. Each class owns its validation. */
export class RoundResponse {
    currentRound;
    startDay;
    endDay;
    name;
    choices;
    constructor(currentRound, startDay, endDay, name, choices) {
        this.currentRound = currentRound;
        this.startDay = startDay;
        this.endDay = endDay;
        this.name = name;
        this.choices = choices;
    }
    static decode(value, path = "RoundResponse") {
        const source = object(value, path);
        const response = new RoundResponse(integer(source.currentRound, `${path}.currentRound`), string(source.startDay, `${path}.startDay`), string(source.endDay, `${path}.endDay`), string(source.name, `${path}.name`), array(source.choices, ChoiceResponse.decode, `${path}.choices`));
        if (source.mostVotedOutcome !== undefined) {
            response.mostVotedOutcome = decodeMostVotedOutcome(source.mostVotedOutcome, `${path}.mostVotedOutcome`);
        }
        return response;
    }
}
export class RoundSummaryResponse {
    currentRound;
    startDay;
    endDay;
    name;
    mostVotedOutcome;
    isPaused;
    openingVoteStartDate;
    constructor(currentRound, startDay, endDay, name, mostVotedOutcome, isPaused, openingVoteStartDate) {
        this.currentRound = currentRound;
        this.startDay = startDay;
        this.endDay = endDay;
        this.name = name;
        this.mostVotedOutcome = mostVotedOutcome;
        this.isPaused = isPaused;
        this.openingVoteStartDate = openingVoteStartDate;
    }
    static decode(value, path) {
        const source = object(value, path);
        return new RoundSummaryResponse(integer(source.currentRound, `${path}.currentRound`), string(source.startDay, `${path}.startDay`), string(source.endDay, `${path}.endDay`), string(source.name, `${path}.name`), decodeMostVotedOutcome(source.mostVotedOutcome, `${path}.mostVotedOutcome`), boolean(source.isPaused, `${path}.isPaused`), nullable(source.openingVoteStartDate, string, `${path}.openingVoteStartDate`));
    }
}
export class ShowVoteResponse {
    name;
    timezone;
    startDate;
    endDate;
    constructor(name, timezone, startDate, endDate) {
        this.name = name;
        this.timezone = timezone;
        this.startDate = startDate;
        this.endDate = endDate;
    }
    static decode(value, path = "ShowVoteResponse") {
        const source = object(value, path);
        const response = new ShowVoteResponse(string(source.name, `${path}.name`), string(source.timezone, `${path}.timezone`), string(source.startDate, `${path}.startDate`), string(source.endDate, `${path}.endDate`));
        if (source.round !== undefined)
            response.round = nullable(source.round, RoundResponse.decode, `${path}.round`);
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
//# sourceMappingURL=show-vote.js.map