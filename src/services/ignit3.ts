import {
  Ignit3Client,
  Ignit3Error,
  type AgentSession,
  type GpuSpec,
  type JobStatus,
  type MarketData,
  type Provider,
  type ProviderApplication,
  type ProviderStatus,
  type QuoteResponse,
  type ReferralInfo,
  type SubmitResponse,
  type WalletInfo,
} from "../sdk/index.js";
import { config } from "../config.js";

export { Ignit3Error };

/**
 * Thin facade over Ignit3Client.
 *
 * - Resolves the API key per-user (Settings override) with a global fallback.
 * - When `IGNIT3_MOCK=true`, serves deterministic demo data so the bot is
 *   fully demoable without a live backend.
 */

const clientCache = new Map<string, Ignit3Client>();

function realClient(apiKey?: string): Ignit3Client {
  const key = apiKey || config.ignit3ApiKey;
  let client = clientCache.get(key);
  if (!client) {
    client = new Ignit3Client({ apiKey: key, baseUrl: config.ignit3BaseUrl });
    clientCache.set(key, client);
  }
  return client;
}

export const ignit3 = {
  quote: (task: string, units: number, apiKey?: string) =>
    config.mock ? mock.quote(task, units) : realClient(apiKey).quote(task, units),

  submit: (task: string, units: number, apiKey?: string) =>
    config.mock ? mock.submit(task, units) : realClient(apiKey).submit(task, units),

  jobStatus: (jobId: string, apiKey?: string) =>
    config.mock ? mock.jobStatus(jobId) : realClient(apiKey).jobStatus(jobId),

  providers: (apiKey?: string) =>
    config.mock ? mock.providers() : realClient(apiKey).providers(),

  market: (apiKey?: string) =>
    config.mock ? mock.market() : realClient(apiKey).market(),

  createSession: (apiKey?: string) =>
    config.mock ? mock.createSession() : realClient(apiKey).createSession(),

  getSession: (sessionId: string, apiKey?: string) =>
    config.mock ? mock.getSession(sessionId) : realClient(apiKey).getSession(sessionId),

  listSessions: (apiKey?: string) =>
    config.mock ? mock.listSessions() : realClient(apiKey).listSessions(),

  closeSession: (sessionId: string, apiKey?: string) =>
    config.mock ? mock.closeSession(sessionId) : realClient(apiKey).closeSession(sessionId),

  linkWallet: (address: string, apiKey?: string) =>
    config.mock ? mock.linkWallet(address) : realClient(apiKey).linkWallet(address),

  getWallet: (apiKey?: string) =>
    config.mock ? mock.getWallet() : realClient(apiKey).getWallet(),

  unlinkWallet: (apiKey?: string) =>
    config.mock ? mock.unlinkWallet() : realClient(apiKey).unlinkWallet(),

  gpuSpecs: (apiKey?: string) =>
    config.mock ? mock.gpuSpecs() : realClient(apiKey).gpuSpecs(),

  getReferral: (apiKey?: string) =>
    config.mock ? mock.getReferral() : realClient(apiKey).getReferral(),

  applyProvider: (gpu: string, region: string, apiKey?: string) =>
    config.mock ? mock.applyProvider(gpu, region) : realClient(apiKey).applyProvider(gpu, region),

  providerStatus: (apiKey?: string) =>
    config.mock ? mock.providerStatus() : realClient(apiKey).providerStatus(),
};

// ---------------------------------------------------------------------------
// Mock backend (used only when IGNIT3_MOCK=true)
// ---------------------------------------------------------------------------

const MOCK_PROVIDERS: Provider[] = [
  { id: "prov_aurora", name: "Aurora Compute", region: "us-east-1", gpuType: "A100 80GB", availableUnits: 24, pricePerUnit: 0.05, currency: "SOL", reliability: 0.992 },
  { id: "prov_helios", name: "Helios Labs", region: "eu-west-1", gpuType: "H100", availableUnits: 12, pricePerUnit: 0.082, currency: "SOL", reliability: 0.987 },
  { id: "prov_nova", name: "Nova Grid", region: "ap-southeast-1", gpuType: "RTX 4090", availableUnits: 40, pricePerUnit: 0.021, currency: "SOL", reliability: 0.961 },
  { id: "prov_quasar", name: "Quasar Node", region: "us-west-2", gpuType: "A6000", availableUnits: 8, pricePerUnit: 0.034, currency: "SOL", reliability: 0.974 },
  { id: "prov_pulsar", name: "Pulsar Net", region: "eu-central-1", gpuType: "L40S", availableUnits: 16, pricePerUnit: 0.041, currency: "SOL", reliability: 0.969 },
  { id: "prov_zenith", name: "Zenith Cloud", region: "sa-east-1", gpuType: "A100 40GB", availableUnits: 6, pricePerUnit: 0.047, currency: "SOL", reliability: 0.955 },
];

const MOCK_GPUS: GpuSpec[] = [
  { model: "H200", vram: 141, available: true, pricePerUnit: 0.15, providersCount: 18 },
  { model: "MI300X", vram: 192, available: true, pricePerUnit: 0.14, providersCount: 8 },
  { model: "H100 SXM", vram: 80, available: true, pricePerUnit: 0.12, providersCount: 42 },
  { model: "A100 80GB", vram: 80, available: true, pricePerUnit: 0.08, providersCount: 65 },
  { model: "L40S", vram: 48, available: true, pricePerUnit: 0.06, providersCount: 22 },
  { model: "RTX 5090", vram: 32, available: true, pricePerUnit: 0.05, providersCount: 34 },
  { model: "A6000", vram: 48, available: true, pricePerUnit: 0.05, providersCount: 31 },
  { model: "RTX 4090", vram: 24, available: true, pricePerUnit: 0.03, providersCount: 128 },
  { model: "RTX 4080", vram: 16, available: true, pricePerUnit: 0.02, providersCount: 45 },
  { model: "L4", vram: 24, available: true, pricePerUnit: 0.015, providersCount: 9 },
  { model: "V100", vram: 32, available: true, pricePerUnit: 0.01, providersCount: 20 },
  { model: "T4", vram: 16, available: false, pricePerUnit: 0.008, providersCount: 12 },
];

const mockJobs = new Map<string, { task: string; units: number; createdAt: string; submittedAt: number }>();
const mockSessions = new Map<string, AgentSession>();
let mockWallet: WalletInfo | null = null;
let mockApplication: ProviderStatus | null = null;

function rid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function delay<T>(value: T, ms = 250): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

const mock = {
  async quote(task: string, units: number): Promise<QuoteResponse> {
    const provider = MOCK_PROVIDERS[Math.floor(Math.random() * MOCK_PROVIDERS.length)];
    return delay({
      taskId: rid("task"),
      task,
      units,
      estimatedCost: +(provider.pricePerUnit * units * 12).toFixed(4),
      currency: "SOL",
      estimatedDuration: units * 45,
      provider: provider.name,
      expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
    });
  },

  async submit(task: string, units: number): Promise<SubmitResponse> {
    const provider = MOCK_PROVIDERS[Math.floor(Math.random() * MOCK_PROVIDERS.length)];
    const jobId = rid("job");
    const createdAt = new Date().toISOString();
    mockJobs.set(jobId, { task, units, createdAt, submittedAt: Date.now() });
    return delay({
      jobId,
      taskId: rid("task"),
      task,
      units,
      status: "queued",
      createdAt,
      provider: provider.name,
    });
  },

  async jobStatus(jobId: string): Promise<JobStatus> {
    const job = mockJobs.get(jobId);
    const now = new Date().toISOString();
    if (!job) {
      // Unknown job → simulate a fresh-but-unknown running job for demo purposes.
      throw new Ignit3Error("Job not found", 404);
    }
    const elapsed = (Date.now() - job.submittedAt) / 1000;
    let status: JobStatus["status"];
    let progress: number;
    if (elapsed < 5) {
      status = "queued";
      progress = 0;
    } else if (elapsed < 30) {
      status = "running";
      progress = Math.min(99, Math.round((elapsed / 30) * 100));
    } else {
      status = "completed";
      progress = 100;
    }
    return delay({
      jobId,
      status,
      progress,
      createdAt: job.createdAt,
      updatedAt: now,
      result: status === "completed"
        ? { output: `https://cdn.ignit3.dev/results/${jobId}.bin`, units: job.units }
        : undefined,
    });
  },

  async providers(): Promise<Provider[]> {
    return delay([...MOCK_PROVIDERS]);
  },

  async market(): Promise<MarketData> {
    const avg = MOCK_PROVIDERS.reduce((s, p) => s + p.pricePerUnit, 0) / MOCK_PROVIDERS.length;
    return delay({
      totalProviders: MOCK_PROVIDERS.length,
      activeJobs: 137,
      averagePrice: +avg.toFixed(4),
      currency: "SOL",
      priceChange24h: +(Math.random() * 12 - 4).toFixed(2),
      volume24h: +(Math.random() * 5000 + 1000).toFixed(2),
      updatedAt: new Date().toISOString(),
    });
  },

  async createSession(): Promise<AgentSession> {
    const now = new Date().toISOString();
    const session: AgentSession = {
      sessionId: rid("sess"),
      status: "active",
      createdAt: now,
      lastActivity: now,
      metadata: { agent: "ignit3-telegram-bot" },
    };
    mockSessions.set(session.sessionId, session);
    return delay(session);
  },

  async getSession(sessionId: string): Promise<AgentSession> {
    const session = mockSessions.get(sessionId);
    if (!session) throw new Ignit3Error("Session not found", 404);
    return delay(session);
  },

  async listSessions(): Promise<AgentSession[]> {
    return delay([...mockSessions.values()]);
  },

  async closeSession(sessionId: string): Promise<AgentSession> {
    const session = mockSessions.get(sessionId);
    if (!session) throw new Ignit3Error("Session not found", 404);
    session.status = "closed";
    session.lastActivity = new Date().toISOString();
    return delay(session);
  },

  async linkWallet(address: string): Promise<WalletInfo> {
    mockWallet = {
      address,
      balance: +(Math.random() * 40 + 1).toFixed(2),
      currency: "SOL",
      linkedAt: new Date().toISOString(),
      reputation: {
        score: 720,
        tier: "gold",
        completedJobs: 48,
        uptime: 0.991,
        updatedAt: new Date().toISOString(),
      },
    };
    return delay(mockWallet);
  },

  async getWallet(): Promise<WalletInfo> {
    if (!mockWallet) throw new Ignit3Error("No wallet linked", 404);
    return delay(mockWallet);
  },

  async unlinkWallet(): Promise<{ success: boolean }> {
    mockWallet = null;
    return delay({ success: true });
  },

  async gpuSpecs(): Promise<GpuSpec[]> {
    return delay([...MOCK_GPUS]);
  },

  async getReferral(): Promise<ReferralInfo> {
    const code = "IGN-X7K9M2";
    return delay({
      code,
      referrals: 12,
      earnings: 2.45,
      currency: "SOL",
      link: `https://t.me/ignit3bot?start=ref_${code.replace("IGN-", "")}`,
    });
  },

  async applyProvider(gpu: string, region: string): Promise<ProviderApplication> {
    mockApplication = {
      applicationId: rid("prov"),
      status: "pending",
      gpuModel: gpu,
      region,
      createdAt: new Date().toISOString(),
      jobsDone: 0,
      earnings: 0,
      currency: "SOL",
      reputation: {
        score: 300,
        tier: "bronze",
        completedJobs: 0,
        uptime: 0,
        updatedAt: new Date().toISOString(),
      },
    };
    return delay({
      applicationId: mockApplication.applicationId,
      status: mockApplication.status,
      gpuModel: mockApplication.gpuModel,
      region: mockApplication.region,
      createdAt: mockApplication.createdAt,
    });
  },

  async providerStatus(): Promise<ProviderStatus> {
    if (!mockApplication) throw new Ignit3Error("No provider application found", 404);
    // Auto-advance to "approved" after a short while for demo purposes.
    if (mockApplication.status === "pending" &&
        Date.now() - new Date(mockApplication.createdAt).getTime() > 20_000) {
      mockApplication.status = "approved";
    }
    return delay(mockApplication);
  },
};
