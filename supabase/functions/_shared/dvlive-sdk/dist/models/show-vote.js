import { Choice } from "./show-vote-choice.js";
/** Public DTOs. Customize field names and transformations in fromResponse(). */
export class Round {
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
    static fromResponse(response) {
        return new Round(response.currentRound, response.startDay, response.endDay, response.name, response.choices.map(Choice.fromResponse));
    }
}
export class ShowVote {
    name;
    timezone;
    currency;
    startDate;
    endDate;
    constructor(name, timezone, currency, startDate, endDate, round) {
        this.name = name;
        this.timezone = timezone;
        this.currency = currency;
        this.startDate = startDate;
        this.endDate = endDate;
        if (round !== undefined)
            this.round = round;
    }
    static fromResponse(response) {
        return new ShowVote(response.name, response.timezone, response.currency, response.startDate, response.endDate, response.round == null ? response.round : Round.fromResponse(response.round));
    }
}
//# sourceMappingURL=show-vote.js.map