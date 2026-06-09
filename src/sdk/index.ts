/**
 * Local implementation of the `@ignit3/sdk` package.
 *
 * The public package is not available on npm and `https://api.ignit3.dev/v1`
 * is the documented (currently unpublished) backend. This module mirrors the
 * exact interface from the SDK reference so the bot would work unchanged
 * against the real package/API once published — just swap the import for
 * `@ignit3/sdk`.
 */

const DEFAULT_BASE_URL = "https://api.ignit3.dev/v1";
const SDK_VERSION = "0.1.0";
const DEFAULT_TIMEOUT_MS = 15_000;

export type JobState = "queued" | "running" | "completed" | "failed";
export type SessionState = "active" | "idle" | "closed";
export type ReputationTier = "bronze" | "silver" | "gold" | "platinum";
export type ApplicationState = "pending" | "approved" | "rejected";

export interface QuoteResponse {
  taskId: string;
  task: string;
  units: number;
  estimatedCost: number;
  currency: string;
  estimatedDuration: number;
  provider: string;
  expiresAt: string;
}

export interface SubmitResponse {
  jobId: string;
  taskId: string;
  task: string;
  units: number;
  status: JobState;
  createdAt: string;
  provider: string;
}

export interface Provider {
  id: string;
  name: string;
  region: string;
  gpuType: string;
  availableUnits: number;
  pricePerUnit: number;
  currency: string;
  reliability: number;
}

export interface MarketData {
  totalProviders: number;
  activeJobs: number;
  averagePrice: number;
  currency: string;
  priceChange24h: number;
  volume24h: number;
  updatedAt: string;
}

export interface AgentSession {
  sessionId: string;
  status: SessionState;
  createdAt: string;
  lastActivity: string;
  metadata?: Record<string, unknown>;
}

export interface JobStatus {
  jobId: string;
  status: JobState;
  progress?: number;
  result?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReputationScore {
  score: number;
  tier: ReputationTier;
  completedJobs: number;
  uptime: number;
  updatedAt: string;
}

export interface WalletInfo {
  address: string;
  balance: number;
  currency: string;
  linkedAt: string;
  reputation?: ReputationScore;
}

export interface GpuSpec {
  model: string;
  vram: number;
  available: boolean;
  pricePerUnit: number;
  providersCount: number;
}

export interface ReferralInfo {
  code: string;
  referrals: number;
  earnings: number;
  currency: string;
  link: string;
}

export interface ProviderApplication {
  applicationId: string;
  status: ApplicationState;
  gpuModel: string;
  region: string;
  createdAt: string;
}

/** Returned by GET /providers/me — application + live operator stats. */
export interface ProviderStatus extends ProviderApplication {
  reputation?: ReputationScore;
  jobsDone: number;
  earnings: number;
  currency: string;
}

export interface Ignit3ClientOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
}

export interface CreateSessionOptions {
  metadata?: Record<string, unknown>;
}

/** Error thrown for any non-2xx API response or transport failure. */
export class Ignit3Error extends Error {
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(message: string, statusCode = 0, details?: unknown) {
    super(message);
    this.name = "Ignit3Error";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class Ignit3Client {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(options: Ignit3ClientOptions) {
    if (!options?.apiKey) {
      throw new Ignit3Error("apiKey is required", 0);
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  // ---- GPU tasks ---------------------------------------------------------

  quote(task: string, units: number): Promise<QuoteResponse> {
    return this.request<QuoteResponse>("POST", "/quote", { task, units });
  }

  submit(task: string, units: number): Promise<SubmitResponse> {
    return this.request<SubmitResponse>("POST", "/jobs", { task, units });
  }

  jobStatus(jobId: string): Promise<JobStatus> {
    return this.request<JobStatus>("GET", `/jobs/${encodeURIComponent(jobId)}`);
  }

  // ---- Market & providers ------------------------------------------------

  providers(): Promise<Provider[]> {
    return this.request<Provider[]>("GET", "/providers");
  }

  market(): Promise<MarketData> {
    return this.request<MarketData>("GET", "/market");
  }

  // ---- Agent sessions ----------------------------------------------------

  createSession(options?: CreateSessionOptions): Promise<AgentSession> {
    return this.request<AgentSession>("POST", "/sessions", options ?? {});
  }

  getSession(sessionId: string): Promise<AgentSession> {
    return this.request<AgentSession>(
      "GET",
      `/sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  listSessions(): Promise<AgentSession[]> {
    return this.request<AgentSession[]>("GET", "/sessions");
  }

  closeSession(sessionId: string): Promise<AgentSession> {
    return this.request<AgentSession>(
      "DELETE",
      `/sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  // ---- Wallet ------------------------------------------------------------

  linkWallet(address: string): Promise<WalletInfo> {
    return this.request<WalletInfo>("POST", "/wallet/link", { address });
  }

  getWallet(): Promise<WalletInfo> {
    return this.request<WalletInfo>("GET", "/wallet");
  }

  unlinkWallet(): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>("DELETE", "/wallet");
  }

  // ---- GPUs & market metadata --------------------------------------------

  gpuSpecs(): Promise<GpuSpec[]> {
    return this.request<GpuSpec[]>("GET", "/gpus");
  }

  // ---- Referral ----------------------------------------------------------

  getReferral(): Promise<ReferralInfo> {
    return this.request<ReferralInfo>("GET", "/referral");
  }

  // ---- Provider onboarding -----------------------------------------------

  applyProvider(gpu: string, region: string): Promise<ProviderApplication> {
    return this.request<ProviderApplication>("POST", "/providers/apply", {
      gpu,
      region,
    });
  }

  providerStatus(): Promise<ProviderStatus> {
    return this.request<ProviderStatus>("GET", "/providers/me");
  }

  // ---- Transport ---------------------------------------------------------

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "User-Agent": `ignit3-sdk/${SDK_VERSION}`,
        },
        body: body !== undefined && method !== "GET"
          ? JSON.stringify(body)
          : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Ignit3Error("Request timed out", 408);
      }
      throw new Ignit3Error(
        `Network error: ${(err as Error).message}`,
        0,
        err,
      );
    } finally {
      clearTimeout(timer);
    }

    const text = await res.text();
    let payload: unknown = undefined;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }

    if (!res.ok) {
      const message =
        (payload && typeof payload === "object" && "message" in payload
          ? String((payload as Record<string, unknown>).message)
          : undefined) || res.statusText || "Request failed";
      throw new Ignit3Error(message, res.status, payload);
    }

    return payload as T;
  }
}
