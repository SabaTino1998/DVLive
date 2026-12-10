import { ShowVoteResponse } from "./responses/show-vote.ts";
import { ShowVoteChoiceResponse } from "./responses/show-vote-choice.ts";
import { GetVoterResponse, VoterPointHistoryResponse } from "./responses/voter.ts";
import { ApiHttpError, ApiRequestError, ApiResponseError } from "./ApiErrors.ts";
import { resolveBaseUrl } from "./environment.ts";
import { ApiResponse } from "./models/api-response.ts";
import { ShowVote } from "./models/show-vote.ts";
import { ShowVoteChoice } from "./models/show-vote-choice.ts";
import { Voter, VoterPointHistory } from "./models/voter.ts";
import {
  GetVoterRequest,
  GetVoterPointHistoryRequest,
} from "./requests/voter.ts";
import { GetShowVoteRequest } from "./requests/show-vote.ts";
import { GetShowVoteChoiceRequest } from "./requests/show-vote-choice.ts";
import type { GetVoterInput, GetVoterPointHistoryInput } from "./requests/voter.ts";
import { DvLiveLogger } from "./logger.ts";

interface HttpResponse extends ApiResponse<unknown> {
  bodyText: string;
}

export interface ApiServiceConfig {
  environment: string | undefined;
  /** INT uses internal hosts; PROD (default) uses external hosts. */
  mode?: string;
  headers?: Record<string, string> | (() => Record<string, string>);
  timeoutMs?: number;
  /** Accepts TRUE/FALSE environment strings or booleans. Defaults to false. */
  logEnable?: boolean | string;
  /** WARNING (default), INFO or DEBUG. Applied only when logging is enabled. */
  logLevel?: string;
}

export class ApiService {
  private readonly url: string;
  private readonly extraHeaders: ApiServiceConfig["headers"];
  private readonly timeoutMs: number;
  private readonly logger: DvLiveLogger;

  constructor(config: ApiServiceConfig) {
    this.url = resolveBaseUrl(config.environment, config.mode);
    this.logger = new DvLiveLogger(config.logEnable, config.logLevel);
    this.extraHeaders = config.headers;
    this.timeoutMs = config.timeoutMs ?? 15000;
    if (!Number.isInteger(this.timeoutMs) || this.timeoutMs <= 0 || this.timeoutMs > 2147483647) {
      throw new TypeError("timeoutMs must be a positive 32-bit integer.");
    }
  }

  async getShowVote(uuid: string): Promise<ApiResponse<ShowVote>> {
    const request = new GetShowVoteRequest(uuid);
    const response = await this.request("getShowVote", `/show-vote/${encodeURIComponent(request.uuid)}`);
    try {
      const decoded = ShowVoteResponse.decode(response.data);
      return new ApiResponse(ShowVote.fromResponse(decoded), response.status, response.headers);
    } catch (cause) {
      this.logger.write("WARNING", "Response decoding failed", { operation: "getShowVote", status: response.status });
      throw new ApiResponseError(response, response.bodyText, cause);
    }
  }

  async getShowVoteChoice(uuid: string): Promise<ApiResponse<ShowVoteChoice>> {
    const request = new GetShowVoteChoiceRequest(uuid);
    const response = await this.request("getShowVoteChoice", `/show-vote-choice/${encodeURIComponent(request.uuid)}`);
    try {
      const decoded = ShowVoteChoiceResponse.decode(response.data);
      return new ApiResponse(ShowVoteChoice.fromResponse(decoded), response.status, response.headers);
    } catch (cause) {
      this.logger.write("WARNING", "Response decoding failed", { operation: "getShowVoteChoice", status: response.status });
      throw new ApiResponseError(response, response.bodyText, cause);
    }
  }

  async getVoter(input: GetVoterInput): Promise<ApiResponse<Voter>> {
    const request = new GetVoterRequest(input?.showVoteUuid, input?.userRef);
    const response = await this.request("getVoter", `${this.voterPath(request.showVoteUuid)}/${encodeURIComponent(request.userRef)}`);
    try {
      const decoded = GetVoterResponse.decode(response.data);
      return new ApiResponse(Voter.fromResponse(decoded), response.status, response.headers);
    } catch (cause) {
      this.logger.write("WARNING", "Response decoding failed", { operation: "getVoter", status: response.status });
      throw new ApiResponseError(response, response.bodyText, cause);
    }
  }

  async getVoterPointHistory(input: GetVoterPointHistoryInput): Promise<ApiResponse<VoterPointHistory>> {
    const request = new GetVoterPointHistoryRequest(
      input?.showVoteUuid,
      input?.userRef,
      input?.type,
      input?.page,
    );
    const query: Record<string, string> = {};
    if (request.type !== undefined) query.type = request.type;
    if (request.page !== undefined) query.page = String(request.page);
    const response = await this.request(
      "getVoterPointHistory",
      `${this.voterPath(request.showVoteUuid)}/${encodeURIComponent(request.userRef)}/point-history`,
      query,
    );
    try {
      const decoded = VoterPointHistoryResponse.decode(response.data);
      return new ApiResponse(VoterPointHistory.fromResponse(decoded), response.status, response.headers);
    } catch (cause) {
      this.logger.write("WARNING", "Response decoding failed", { operation: "getVoterPointHistory", status: response.status });
      throw new ApiResponseError(response, response.bodyText, cause);
    }
  }

  private voterPath(showVoteUuid: string): string {
    return `/show-vote/${encodeURIComponent(showVoteUuid)}/voter`;
  }

  private async request(
    operation: string,
    path: string,
    query?: Record<string, string>,
  ): Promise<HttpResponse> {
    const extra = typeof this.extraHeaders === "function" ? this.extraHeaders() : this.extraHeaders;
    const headers = new Headers({ Accept: "application/json" });
    new Headers(extra).forEach((value, key) => headers.set(key, value));
    const signal = AbortSignal.timeout(this.timeoutMs);
    const started = Date.now();
    const secrets: string[] = [];
    headers.forEach((value, key) => {
      if (/authorization|token|key|x-internal-auth/i.test(key)) secrets.push(value, value.replace(/^Bearer\s+/i, ""));
    });
    const voterRef = path.match(/\/voter\/([^/]+)/)?.[1];
    if (voterRef) secrets.push(voterRef, decodeURIComponent(voterRef));
    const url = new URL(this.url + path);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== "") url.searchParams.set(key, value);
      }
    }
    const urlForLogs = url.href.replace(/(\/voter\/)[^/?#]+/, "$1[REDACTED]");
    const context = { operation, method: "GET", url: urlForLogs };
    this.logger.write("INFO", "Request started", context, secrets);
    this.logger.write("DEBUG", "Request details", context, secrets);
    let response: Response;
    let text: string;
    try {
      response = await fetch(url, {
        method: "GET", headers, signal, redirect: "error",
      });
      // Keep body reading inside the timeout/network boundary as well.
      text = await response.text();
    } catch (cause) {
      const timedOut = signal.aborted || (cause instanceof Error && cause.name === "TimeoutError");
      this.logger.write("WARNING", timedOut ? "Request timed out" : "Network request failed", {
        ...context, durationMs: Date.now() - started,
      }, secrets);
      throw new ApiRequestError(timedOut ? "timeout" : "network", cause);
    }
    const result = { ...context, status: response.status, durationMs: Date.now() - started };
    this.logger.write("INFO", "HTTP response received", result, secrets);
    let document: unknown;
    try {
      document = JSON.parse(text);
    } catch (cause) {
      if (response.ok) {
        this.logger.write("WARNING", "Response is not valid JSON", result, secrets);
        throw new ApiResponseError(response, text, cause);
      }
      // Preserve non-JSON error responses unchanged.
    }
    this.logger.write("DEBUG", "Response details", { ...result, body: document ?? "[Non-JSON body omitted]" }, secrets);
    if (!response.ok) {
      this.logger.write("WARNING", "HTTP request failed", result, secrets);
      throw new ApiHttpError(response, text, document);
    }
    return { data: document, status: response.status, headers: new Headers(response.headers), bodyText: text };
  }
}
