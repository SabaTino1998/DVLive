/** Supported operations. Values match the public mode query parameter. */
export var ApiModes;
(function (ApiModes) {
    ApiModes["GetShowVoteChoice"] = "getShowVoteChoice";
    ApiModes["GetShowVote"] = "getShowVote";
    ApiModes["GetVoter"] = "getVoter";
    ApiModes["GetVoterPointHistory"] = "getVoterPointHistory";
})(ApiModes || (ApiModes = {}));
export const API_MODES = {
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
export function getModeCatalog() {
    return {
        name: "DVLive",
        description: "Select a mode in the URL query. The params list contains required query parameters. Pass the DV Live token in the bearer-token header.",
        modes: API_MODES,
    };
}
/** Exact, case-sensitive parsing. Missing or unsupported modes return the catalog. */
export function parseMode(value) {
    const mode = Object.values(ApiModes).find((mode) => mode === value);
    return mode === undefined ? { mode: null, catalog: getModeCatalog() } : { mode, catalog: null };
}
//# sourceMappingURL=ApiModes.js.map