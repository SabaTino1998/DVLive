#!/usr/bin/env bash
set -euo pipefail

# Local configuration: edit the defaults after :- below; no export is needed.
SHOW_VOTE_UUID="${SHOW_VOTE_UUID:-11111111-1111-4111-8111-111111111101}"
POINT_HISTORY_TYPE="${POINT_HISTORY_TYPE:-additional}"
POINT_HISTORY_PAGE="${POINT_HISTORY_PAGE:-1}"
OUT_FILE="${OUT_FILE:-}"

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/smoke-dvlive-common.sh"

PARAMS=$(jq -n \
  --arg show "$SHOW_VOTE_UUID" \
  --arg type "$POINT_HISTORY_TYPE" \
  --argjson page "$POINT_HISTORY_PAGE" \
  '{showVoteUuid:$show,type:$type,page:$page}')
dvlive_request getVoterPointHistory GET "$PARAMS"
dvlive_assert '(.additional | type == "array" or . == null) and (.purchased | type == "array" or . == null)' 'expected VoterPointHistoryResponse'
dvlive_output getVoterPointHistory