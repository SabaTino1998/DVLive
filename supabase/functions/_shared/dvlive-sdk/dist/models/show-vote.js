import { Choice } from "./show-vote-choice.js";
export var MostVotedOutcome;
(function (MostVotedOutcome) {
    MostVotedOutcome["Saved"] = "SAVED";
    MostVotedOutcome["Eliminated"] = "ELIMINATED";
})(MostVotedOutcome || (MostVotedOutcome = {}));
/** Public DTOs. Customize field names and transformations in fromResponse(). */
export class Round {
    currentRound;
    startDay;
    endDay;
    name;
    choices;
    constructor(currentRound, startDay, endDay, name, choices, mostVotedOutcome) {
        this.currentRound = currentRound;
        this.startDay = startDay;
        this.endDay = endDay;
        this.name = name;
        this.choices = choices;
        if (mostVotedOutcome !== undefined)
            this.mostVotedOutcome = mostVotedOutcome;
    }
    static fromResponse(response) {
        return new Round(response.currentRound, response.startDay, response.endDay, response.name, response.choices.map(Choice.fromResponse), response.mostVotedOutcome);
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