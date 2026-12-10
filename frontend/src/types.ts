export interface Session { email: string; needsRegistration: boolean }
export interface Choice {
  uuid: string; firstname: string; lastname: string; status: string; isNominated?: boolean;
  bio?: string | null; desktopPicture?: string | null; mobilePicture?: string | null;
}
export interface ChoiceDetail extends Choice {
  showVoteUuid: string; order: number;
  eliminatedRound?: { uuid: string; round: number } | null;
  reintroducedRound?: { uuid: string; round: number } | null;
}
interface RoundSummary {
  currentRound: number; name: string; startDay: string; endDay: string;
  mostVotedOutcome: 'SAVED' | 'ELIMINATED'; isPaused: boolean; openingVoteStartDate: string | null;
}
export interface Show {
  name: string; timezone: string; startDate: string; endDate: string;
  rounds?: { currentRound: RoundSummary | null; nextRound: RoundSummary | null };
  candidates?: Choice[];
}
export interface Voter {
  remainingPoints: number;
  balance: { standardPoint?: number; additionalPoint?: number; purchasedPoint?: number };
}
