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
export class RoundSummary {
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
    static fromResponse(response) {
        return new RoundSummary(response.currentRound, response.startDay, response.endDay, response.name, response.mostVotedOutcome, response.isPaused, response.openingVoteStartDate);
    }
}
export class ShowVote {
    name;
    timezone;
    startDate;
    endDate;
    constructor(name, timezone, startDate, endDate, round, rounds, candidates) {
        this.name = name;
        this.timezone = timezone;
        this.startDate = startDate;
        this.endDate = endDate;
        if (round !== undefined)
            this.round = round;
        if (rounds !== undefined)
            this.rounds = rounds;
        if (candidates !== undefined)
            this.candidates = candidates;
    }
    static fromResponse(response) {
        const rounds = response.rounds;
        return new ShowVote(response.name, response.timezone, response.startDate, response.endDate, response.round == null ? response.round : Round.fromResponse(response.round), rounds && {
            currentRound: rounds.currentRound && RoundSummary.fromResponse(rounds.currentRound),
            nextRound: rounds.nextRound && RoundSummary.fromResponse(rounds.nextRound),
        }, response.candidates?.map(Choice.fromResponse));
    }
}
//# sourceMappingURL=show-vote.js.map