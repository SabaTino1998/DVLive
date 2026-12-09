#!/usr/bin/env bash
set -euo pipefail

# Local configuration: edit the defaults after :- below; no export is needed.
SHOW_VOTE_UUID="${SHOW_VOTE_UUID:-11111111-1111-4111-8111-111111111101}"
OUT_FILE="${OUT_FILE:-}"

source "$(cd "$(dirname "$0")" && pwd)/smoke-dvlive-common.sh"

PARAMS=$(jq -n --arg uuid "$SHOW_VOTE_UUID" '{uuid:$uuid}')
dvlive_request getShowVote GET "$PARAMS"
dvlive_assert '(.timezone | type == "string" and length > 0)' 'expected a nonempty show timezone'
dvlive_assert '(.name | type == "string") and (.startDate | type == "string") and (.endDate | type == "string") and (.round == null or (.round | type == "object"))' 'expected ShowVoteResponse'
dvlive_assert '
  def round_summary:
    . == null or (type == "object"
      and (.currentRound | type == "number" and . == floor)
      and (.startDay | type == "string")
      and (.endDay | type == "string")
      and (.name | type == "string")
      and (.mostVotedOutcome == "SAVED" or .mostVotedOutcome == "ELIMINATED")
      and (.isPaused | type == "boolean")
      and has("openingVoteStartDate")
      and (.openingVoteStartDate | . == null or type == "string"));
  .rounds | type == "object"
    and has("currentRound") and (.currentRound | round_summary)
    and has("nextRound") and (.nextRound | round_summary)
' 'expected rounds with currentRound and nextRound summaries or null'
dvlive_assert '
  .candidates | type == "array" and all(.[];
    type == "object"
    and (.uuid | type == "string")
    and (.firstname | type == "string")
    and (.lastname | type == "string")
    and (.status == "PRESENT" or .status == "EVICTED")
    and ((has("isNominated") | not) or (.isNominated | type == "boolean")))
' 'expected a candidates array with the same participant fields as round.choices'
dvlive_output getShowVote
