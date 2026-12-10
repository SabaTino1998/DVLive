/** Supported operations. Values match the public mode query parameter. */
export enum ApiModes {
  GetShowVoteChoice = "getShowVoteChoice",
  GetShowVote = "getShowVote",
  GetVoter = "getVoter",
  GetVoterPointHistory = "getVoterPointHistory",
}

export interface ApiModeDefinition {
  readonly method: "GET" | "POST";
  /** Required URL query parameters, excluding mode itself. */
  readonly params: readonly string[];
  /** Supported JSON body fields. */
  readonly body: readonly string[];
  readonly requiredBody?: readonly string[];
  readonly description: string;
  readonly response: string;
}

export const API_MODES: Readonly<Record<ApiModes, ApiModeDefinition>> = {
  [ApiModes.GetShowVoteChoice]: {
    method: "GET", params: ["uuid"], body: [],
    description: "Returns a participant: UUID, name, status, order, biography, images, and elimination/reintroduction rounds.",
    response: "ShowVoteChoice",
  },
  [ApiModes.GetShowVote]: {
    method: "GET", params: ["uuid"], body: [],
    description: "Returns show details, current and next round summaries, and candidates.",
    response: "ShowVote",
  },
  [ApiModes.GetVoter]: {
    method: "GET", params: ["showVoteUuid", "userRef"], body: [],
    description: "Returns the voter reference and contact details, remaining points, fraud status, and balance breakdown.",
    response: "Voter",
  },
  [ApiModes.GetVoterPointHistory]: {
    method: "GET", params: ["showVoteUuid", "type", "page"], body: [],
    description: "Returns credited point history for the voter (newest first), optionally filtered by type and paginated.",
    response: "VoterPointHistory",
  },
};


export interface ModeCatalog {
  name: "DVLive";
  description: string;
  modes: Readonly<Record<ApiModes, ApiModeDefinition>>;
}

export type ModeParseResult =
  | { mode: ApiModes; catalog: null }
  | { mode: null; catalog: ModeCatalog };

export function getModeCatalog(): ModeCatalog {
  return {
    name: "DVLive",
    description: "Select a mode in the URL query. The params list contains required query parameters. Pass the DV Live token in the bearer-token header.",
    modes: API_MODES,
  };
}

/** Exact, case-sensitive parsing. Missing or unsupported modes return the catalog. */
export function parseMode(value: string | null | undefined): ModeParseResult {
  const mode = Object.values(ApiModes).find((mode) => mode === value);
  return mode === undefined ? { mode: null, catalog: getModeCatalog() } : { mode, catalog: null };
}
