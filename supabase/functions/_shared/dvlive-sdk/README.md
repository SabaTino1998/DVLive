# @digitalvirgo/dvlive-api

TypeScript SDK for the six DV Live voting endpoints. Uses standard `fetch` and
returns mapped data together with the original HTTP status and response headers.
No runtime dependencies, Deno globals, server configuration, or injected HTTP client.
Node.js >=18 or a compatible fetch runtime (including Supabase/Deno) is required.

## Usage

```ts
import { ApiService, type ApiResponse, type ShowVote } from "@digitalvirgo/dvlive-api";

const api = new ApiService({
  environment: "STAG",
  headers: {
    Authorization: `Bearer ${apiToken}`,
    ...(token ? { "X-Internal-Auth": token } : {}),
  },
  timeoutMs: 15_000,
});

const result: ApiResponse<ShowVote> = await api.getShowVote(showUuid);
console.log(result.data.name);
console.log(result.status);
console.log(result.headers.get("x-request-id"));
```

`headers` accepts a static record or a synchronous callback evaluated for every
request. The SDK provides `Accept: application/json` and, for JSON bodies,
`Content-Type: application/json`; supplied headers override these defaults.
`environment` is required and accepts exactly `"DEV"`, `"STAG"` or `"PROD"` (case-sensitive).
The SDK selects the base URL internally; callers do not configure a URL:

| Environment | Base URL |
| --- | --- |
| `DEV` | `https://dev-webshow-engine.dv-live.com` |
| `STAG` | `https://stag-webshow-engine.dv-live.com` |
| `PROD` | `https://webshow-engine.dv-live.com` |

`ApiServiceConfig.mode` accepts `"INT"` or `"PROD"` and defaults to `"PROD"`
when absent. Invalid values throw `TypeError`. Mode is independent of environment.
`INTERNAL_BASE_URLS` has the same keys as `BASE_URLS`, with internal hosts:

| Environment | INT base URL |
| --- | --- |
| `DEV` | `https://int-dev-webshow-engine.dv-live.com` |
| `STAG` | `https://int-stag-webshow-engine.dv-live.com` |
| `PROD` | `https://int-webshow-engine.dv-live.com` |

Interactive API docs (Swagger UI) live on those same internal hosts at `/api/doc`
(for example `https://int-dev-webshow-engine.dv-live.com/api/doc` on **DEV**). **Company VPN required.**
See [runner/dvlive-api.md](../../../../runner/dvlive-api.md#interactive-documentation-swagger-ui).

Authentication is supplied through `headers` by the application. Both the Edge
Function and the runner require `DVLIVE_API_TOKEN_<environment>` and send
`Authorization: Bearer <selected-api-token>` in INT and PROD modes.
Only PROD also uses optional `X-Internal-Auth`; INT omits it.

The URL mapping is maintained centrally in `src/environment.ts`.
Invalid or missing environments throw `TypeError`; there is no implicit fallback.
`ApiEnvironment` is internal and is not exported. `ApiServiceConfig.environment`
accepts `string | undefined`, allowing callers to pass an environment variable
directly; supported values and missing configuration are validated by the SDK.
Path parameters are encoded by the SDK, so pass their original values.
The default timeout is 15 seconds and also covers reading the response body.
Redirects are rejected and requests are never retried automatically.

## Methods and models

Every method returns `Promise<ApiResponse<T>>`:

```ts
class ApiResponse<T> {
  constructor(
    readonly data: T,
    readonly status: number,
    readonly headers: Headers,
  ) {}
}
```

| Method | Public input | Response data |
| --- | --- | --- |
| `getShowVote(uuid)` | UUID string | `ShowVote` |
| `getShowVoteChoice(uuid)` | UUID string | `ShowVoteChoice` |
| `getVoter(input)` | `GetVoterInput` | `Voter` |
| `getVoterPointHistory(input)` | `GetVoterPointHistoryInput` | `VoterPointHistory` |
| `createVoter(input)` | `CreateVoterInput` | `CreateVoterResult` |
| `castVote(input)` | `CastVoteInput` | `CastVoteResult` |

`ApiResult` is the exported union of all six operation result models. Dispatchers
that support multiple modes can return `ApiResponse<ApiResult>`; individual SDK
methods retain their specific model return types.

### Plain typed inputs

Call methods with strings or plain objects. No request or body classes need to be
imported. The SDK constructs and validates its internal requests before accessing
credentials or making an HTTP call:

```ts
await api.getShowVote(showUuid);
await api.getShowVoteChoice(choiceUuid);
await api.getVoter({ showVoteUuid: showUuid, userRef });
await api.getVoterPointHistory({ showVoteUuid: showUuid, userRef, type: "additional", page: 1 });
await api.createVoter({ showVoteUuid: showUuid, uniqRef: userRef });
await api.castVote({
  showVoteUuid: showUuid,
  userRef,
  votes: [{ choiceUuid, nbVotes: 1 }],
});
```

`GetVoterInput`, `CreateVoterInput`, `CastVoteInput`, and
`CastVoteChoiceInput` are optional type-only imports for consumer annotations.
Their definitions live beside the corresponding request classes in
`src/requests/voter.ts`; ordinary calls infer the types.

### Raw JSON from HTTP adapters

POST methods also accept a separate raw body as a second argument, keeping
untrusted JSON validation inside the SDK without exposing decoders:

```ts
const body: unknown = await request.json();
const result = await api.castVote({ showVoteUuid, userRef }, body);
// Also supported:
await api.createVoter({ showVoteUuid }, body);
```

The one-argument form takes the flat typed input; the two-argument form
takes route parameters and raw JSON. Supplying `undefined` as the second argument
is an invalid body, not a request to fall back to the first argument.

The SDK selects known body fields explicitly and ignores extra properties,
including extra fields in individual votes. Route values come from the first
argument and cannot be overridden by JSON body fields. Only selected body fields
are serialized to upstream POST JSON; route parameters stay in the URL.
Caller inputs are not mutated. Internal validated requests and bodies are frozen,
with copied vote arrays, to preserve the values used by the HTTP call.

The package root exports the service, configuration and input types, public model
classes, field types, errors, and mode/catalog utilities. Request classes, body
classes, decoders, wire responses, and helpers remain internal. No separate Edge
entrypoint is needed; HTTP adapters use the same public service methods.

The public DTOs are `ShowVote`, `ShowVoteChoice`, `Voter`, `CreateVoterResult`,
and `CastVoteResult`. Previous public `*Response` names have been
removed rather than retained as aliases. The mode catalog now reports DTO names.
Field names in the returned JSON are unchanged; additional upstream fields are omitted.

`getShowVote` exposes `ShowVote.timezone` as a required string containing the
show's IANA time zone identifier, for example `Europe/Paris`. The SDK passes
through the upstream value and preserves the offsets in the date strings.
The public constructor accepts
`new ShowVote(name, timezone, startDate, endDate, round?, rounds?, candidates?)`.

`ShowVote.round.mostVotedOutcome` uses the public `MostVotedOutcome` enum
(`SAVED` or `ELIMINATED`). The field is present when DV Live supplies it.

`ShowVote.rounds` contains `currentRound` and `nextRound`, each a
`RoundSummary` or `null`. Summaries include the round number, name, dates,
`mostVotedOutcome`, `isPaused` and nullable `openingVoteStartDate`.
`ShowVote.candidates` is a top-level array of the same `Choice` model used
by `round.choices`. The SDK includes these fields when DV Live supplies them.

`ShowVote.round.choices` exposes `isNominated?: boolean` on each `Choice`.
`getShowVoteChoice` also exposes `isNominated?: boolean` on `ShowVoteChoice`;
true and false are preserved, omission remains supported, and other types are rejected.
When supplied, it must be a boolean; `true` and `false` are preserved, and an
absent field remains absent.

`votes`, `choiceUuid`, and `nbVotes` are required in vote requests.
`REFERAL` retains the upstream spelling. Successful vote and credit DTOs
include `nbVoteRemaining`.

### Response decoding and model construction

Each service method follows this flow:

```text
DV Live JSON → Response.decode() → Model.fromResponse() → ApiResponse<Model>
```

- `src/responses/` defines classes with upstream field names and static `decode()`
  methods that validate unknown JSON. Required fields, primitive types, integer
  values, enums, arrays, and nested objects follow the local OpenAPI contract.
  These methods do not coerce numeric strings, parse dates, or invent fallback values.
- `src/models/` defines public classes with constructors and static `fromResponse()`
  factories. Customize field names, computed values, and nested output structures
  inside these factories. Models refer to response types through `import type`,
  without a runtime dependency on response classes.
- `ApiService` receives unknown JSON from the HTTP transport, calls the response
  class's `decode()`, and constructs the model through `fromResponse()`. The transport
  accepts no decoder callbacks. There is no separate converters directory.

For example, the show service builds its result using:

```ts
const decoded = ShowVoteResponse.decode(response.data);
const data = ShowVote.fromResponse(decoded);
return new ApiResponse(data, response.status, response.headers);
```

To expose `title` instead of `name`, rename the `ShowVote` constructor property
in `src/models/show-vote.ts` and pass `response.name` to that constructor in
`ShowVote.fromResponse()`. Keep `ShowVoteResponse.name` and its decoding unchanged.
The model constructor can also be used directly with your own field values.
Model and envelope classes are exported as runtime values, so `new ShowVote(...)`,
`ShowVote.fromResponse(...)`, and `result.data instanceof ShowVote` are supported.

Nested round choices, participant rounds, and voter balances have their own
constructors and factories. They produce model instances independent of response
objects. Absent optional fields remain absent, explicit nulls remain null, and
only selected fields are returned. Factories build from validated response data;
runtime validation of raw JSON belongs to `Response.decode()`.

Invalid successful responses reject with `ApiResponseError`, retaining the
original body, status, and headers. Field decoding failures are available as
`error.cause`, including paths such as `ShowVoteResponse.round.choices[0].uuid`.
HTTP error responses bypass successful response decoding and keep their original
payload. The transport's raw body text stays internal.

The Edge Function serializes `result.data`, so changes to model fields and
`fromResponse()` also change its public JSON response. Properties are instance
data; static methods and class prototypes are not included in the serialized JSON.

Internal request and body constructors validate path values, optional strings,
nullable phone values, acquisition types, and positive integer counts. Votes
require a non-empty array with valid choice identifiers and counts. Input
validation failures reject the service promise with `ApiValidationError` before
credentials or HTTP calls. Missing, blank, and dot-segment path values are rejected.
Optional fields remain optional; constraints such as lengths and phone formatting
remain with the upstream API.

HTTP status codes are preserved. The OpenAPI documents 200 for GET and 201 for
POST, but the SDK also preserves other successful statuses returned by the server.

## Mode enum, parsing and catalog

The SDK exports `ApiModes` (a string enum), `parseMode`, `getModeCatalog`, and
`API_MODES`. Query values remain `getShowVote`, `getShowVoteChoice`, `getVoter`,
`getVoterPointHistory`, `createVoter` and `castVote`. Enum members use PascalCase, for example
`ApiModes.GetShowVote` and `ApiModes.CastVote`.

```ts
import { ApiModes, parseMode } from "@digitalvirgo/dvlive-api";

const parsed = parseMode(url.searchParams.get("mode"));
if (parsed.mode === null) {
  return json(parsed.catalog); // Complete catalog, HTTP 200.
}

switch (parsed.mode) { // ApiModes, not an arbitrary string.
  case ApiModes.GetShowVote: {
    const result = await api.getShowVote(uuid);
    return json(result.data, result.status);
  }
  // Handle the remaining enum members.
}
```

`parseMode(value)` accepts a string, null or undefined and returns a discriminated
union: `{ mode: ApiModes, catalog: null }` or `{ mode: null, catalog: ModeCatalog }`.
Parsing is exact and case-sensitive; empty, missing and unsupported values return
the same catalog rather than throwing or silently choosing an operation.

The catalog contains `name`, an English description, and `modes`, keyed by enum
values. Every definition includes the HTTP method, English description, required
query parameters (`params`), supported JSON fields (`body`), required JSON fields
when applicable (`requiredBody`), and the response interface name (`response`).
`getModeCatalog()` returns this catalog directly; `API_MODES` is the typed registry
used by the Edge Function to select the HTTP method and expose the catalog. Mode metadata lives
only in the SDK.

The Edge Function returns the catalog with HTTP 200 for missing or unsupported
modes before reading a body, token or environment configuration, including on POST.
OPTIONS retains its usual CORS preflight response. Valid modes still enforce their
HTTP method, required parameters and authentication.

## Errors

```ts
import { ApiHttpError, ApiRequestError, ApiResponseError, ApiValidationError } from "@digitalvirgo/dvlive-api";

try {
  await api.getVoter({ showVoteUuid: showUuid, userRef });
} catch (error) {
  if (error instanceof ApiValidationError) {
    console.log(error.message); // Invalid request parameter or body; no HTTP request was sent.
  } else if (error instanceof ApiHttpError) {
    console.log(error.status, error.statusText);
    console.log(error.document); // Parsed JSON, when available; can be null.
    console.log(error.bodyText); // Original response text, including non-JSON.
  } else if (error instanceof ApiRequestError) {
    console.log(error.kind); // "network" or "timeout"
  } else if (error instanceof ApiResponseError) {
    console.log(error.status, error.bodyText, error.cause); // Successful HTTP, invalid response contract.
  }
}
```

`ApiValidationError` represents invalid request parameters or bodies, including when the SDK is
used directly outside Supabase. `ApiHttpError` represents any non-2xx response, including empty and non-JSON error
bodies. `ApiResponseError` represents successful responses with missing, malformed,
non-object JSON, or fields that do not match the response contract. `ApiRequestError` includes the underlying failure as `cause`.
Invalid environment or timeout configuration throws `TypeError`.
Logging is disabled by default. When enabled, credentials and personal fields are redacted.

## Logging

Logging is opt-in and configured per `ApiService` instance. The SDK does not read
`.env` directly: the application or Edge Function passes the environment values.

```ts
const api = new ApiService({
  environment: env("DVLIVE_ENV"),
  headers: {
    Authorization: `Bearer ${apiToken}`,
    ...(token ? { "X-Internal-Auth": token } : {}),
  },
  logEnable: env("DVLIVE_LOG_ENABLE"),
  logLevel: env("DVLIVE_LOG_LEVEL"),
});
```

```dotenv
DVLIVE_LOG_ENABLE=TRUE
DVLIVE_LOG_LEVEL=DEBUG
```

| Setting | Values | Missing value |
| --- | --- | --- |
| `DVLIVE_LOG_ENABLE` → `logEnable` | `TRUE`, `FALSE` (or booleans in code) | `FALSE` |
| `DVLIVE_LOG_LEVEL` → `logLevel` | `WARNING`, `INFO`, `DEBUG` | `WARNING` |

Without `DVLIVE_LOG_ENABLE=TRUE`, no SDK logs are emitted, even if a level is set.
`logLevel` is ignored while logging is disabled. Strings are trimmed and compared
case-insensitively. Invalid enable values or enabled log levels throw `TypeError`.
The public `LogLevel` type is available for application annotations.

- `WARNING`: HTTP failures, network errors, timeouts, invalid JSON and response decoding failures.
- `INFO`: includes WARNING, plus request start, operation, method, sanitized URL,
  HTTP status and duration in milliseconds.
- `DEBUG`: includes INFO, plus sanitized request and parsed response bodies.

Output uses `console.warn`, `console.info`, and `console.debug`, prefixed with
`[DVLive][LEVEL]`. Logs appear in the runtime executing the SDK: the terminal
running `supabase functions serve`, or the deployed function logs in the Supabase
dashboard. For SDK consumers running in a browser or React Native, use the
browser/development console and enable its debug/verbose filter for DEBUG messages.
In this repository Expo calls the Edge Function, so SDK logs are in Supabase;
SmartUser client logs remain separate.

Authorization headers are never printed. User references in URL paths, tokens,
contact details, names and other sensitive fields are redacted. Non-JSON raw
bodies and raw exception causes are omitted. Returned API data and errors remain
unchanged. Logging failures never affect requests. Invalid input rejected before
an HTTP request is not part of the transport log.

## Supabase integration

The Edge Function maps the package name to `supabase/functions/_shared/dvlive-sdk/src/index.ts` through its
`deno.json`, so local serving and deployment do not require npm publication or a
prebuilt `dist/`. Set the Supabase environment file to:

```dotenv
DVLIVE_MODE=PROD
DVLIVE_API_TOKEN_DEV=
DVLIVE_API_TOKEN_STAG=<stag-api-token>
DVLIVE_API_TOKEN_PROD=
DVLIVE_ENV=STAG
# DVLIVE_ALB_TOKEN_DEV=<alb-token-for-dev-webshow-engine>
# DVLIVE_ALB_TOKEN_STAG=<alb-token-for-stag-webshow-engine>
# DVLIVE_ALB_TOKEN_PROD=<alb-token-for-webshow-engine>
```

The Edge Function passes `DVLIVE_ENV` directly as `environment` to the SDK.
It also passes `DVLIVE_MODE` as `mode`, defaulting to `PROD` when absent.
In both modes, it requires a nonblank `DVLIVE_API_TOKEN_<environment>` and sends it as a Bearer token.
In PROD mode, it additionally reads only `DVLIVE_ALB_TOKEN_${DVLIVE_ENV}` and passes a non-blank value
through `headers` as `X-Internal-Auth`; absent or blank values omit the header.
In INT mode, it does not read ALB tokens and supplies only
`Authorization: Bearer <selected-api-token>` through `headers`. The app JWT is
verified by the Edge Function and is never forwarded upstream.
The SDK validates supported environments and selects the upstream base URL.
Missing or invalid environment returns HTTP 500; the catalog remains available.
The SDK does not read `.env` or cache authentication.

The Edge Function handles HTTP method, query and header extraction, content type
and JSON parsing, then passes path values and raw JSON to the SDK service. Its HTTP query parameters
and POST body format remain unchanged. Request parameter and body validation is owned by the SDK; the Edge Function
converts `ApiValidationError` to HTTP 400.

The Edge Function serializes the mapped `result.data` with `result.status`.
The SDK's response wrapper is not exposed in
the public JSON response. HTTP errors retain their upstream body and status;
network/decoding errors become 502, and timeouts become 504.

After publication, replace the local Deno import mapping with a pinned
`npm:@digitalvirgo/dvlive-api@VERSION` specifier. Publication is not performed by
the development or verification commands below.

## Development and packaging

From the repository root (Node.js >=22.18 for development tests):

```sh
npm ci --prefix supabase/functions/_shared/dvlive-sdk
npm --prefix supabase/functions/_shared/dvlive-sdk run check
npm --prefix supabase/functions/_shared/dvlive-sdk test
```

`check` checks source types, the public method contracts and the Edge Function.
`build` cleans `dist/` before compiling ESM and declarations so obsolete models
are not packaged. `test` builds the package, tests request and response validation,
model constructors and factories, nested model independence, and mocked HTTP calls, then checks the public
declarations as a consumer would use them.
SDK tests use mocked HTTP responses and do not create real votes or credits.
Verify the Edge Function separately by running the relevant smoke script for each
operation against an active local or remote function; see `script/README.md`.

```sh
npm --prefix supabase/functions/_shared/dvlive-sdk run build
npm pack ./supabase/functions/_shared/dvlive-sdk --dry-run
```

The package exports only its root API. Published artifacts include `dist/` and
this README; source tests and Supabase credentials are excluded. A `prepack`
script builds the package before packaging. The npm scope must be configured
for the target registry before a separate publication step.

Vote crediting (`add-vote`) is intentionally excluded from the SDK and Edge Function.
Use the standalone direct-curl smoke test `script/smoke-add-vote.sh`.
