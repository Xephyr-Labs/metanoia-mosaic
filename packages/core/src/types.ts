export type UserIdentity = { userId: string; profile?: Record<string, unknown> };
export type IdentityResolver = (request: Request) => UserIdentity | null | Promise<UserIdentity | null>;
export type ChatbotToolContext = { request: Request; identity: UserIdentity; instanceId: string; conversationId: string; requestId?: string; signal: AbortSignal };
export type ChatbotTool = { name: string; description: string; parameters: Record<string, unknown>; displayName?: string; execute: (args: Record<string, unknown>, context: ChatbotToolContext) => unknown | Promise<unknown> };

export type Capabilities = {
  images?: { enabled: boolean; maxBytes?: number; maxCount?: number; maxDimension?: number };
  /**
   * Files the user attaches for the model to read (PDF, Word, plain text). Mosaic ships no parsers:
   * `extract` turns an upload into text; without it only text/* files are read (as UTF-8). The text
   * (cut to maxChars) is added to the user's message, so later turns still see it.
   */
  documents?: { enabled: boolean; extract?: (file: { bytes: Buffer; mime: string; name: string }) => string | Promise<string>; types?: string[]; maxBytes?: number; maxChars?: number; maxCount?: number };
  voiceInput?: { enabled: boolean; baseUrl?: string; apiKey?: string; model?: string; maxBytes?: number; maxSeconds?: number };
  voiceOutput?: { enabled: boolean; baseUrl?: string; apiKey?: string; model?: string; voice?: string };
  /** Opt-in contextual follow-up prompts. Generates one additional short provider completion per turn. */
  /** inline: the model appends the suggestions to its answer (no second call); see inline-suggestions.ts. */
  suggestions?: { enabled: boolean; count?: number; inline?: boolean };
  /** Tells the model it may answer with tables, charts, choices, Mermaid, SVG, and math. Defaults to enabled. */
  richResponses?: { enabled: boolean };
  webSearch?: { enabled: boolean; engine?: "auto" | "native" | "exa" | "firecrawl" | "parallel" | "perplexity"; maxResults?: number; maxTotalResults?: number; maxUses?: number; allowedDomains?: string[]; excludedDomains?: string[] };
};

export type Branding = {
  name?: string; avatarUrl?: string; greeting?: string; suggestedPrompts?: string[];
  personality?: string; locale?: string; theme?: "light" | "dark" | "system";
  colors?: Record<string, string>; font?: string; placement?: "bottom-right" | "bottom-left";
  width?: number; height?: number; launcher?: "bubble" | "button";
};

export type ContextLimits = {
  inputTokens?: number; outputTokens?: number; recentMessages?: number; historyTokens?: number;
  summaryAfterMessages?: number; memoryCount?: number; memoryChars?: number;
  imageTokenReserve?: number; personalizationTokens?: number; toolTokenReserve?: number;
};

export type PersonalizationOptions = { autoMemory?: boolean; memoryEveryMessages?: number };

export type ChatbotOptions = {
  instanceId?: string;
  provider: {
    baseUrl: string; apiKey: string; model: string; timeoutMs?: number;
    headers?: Record<string, string>;
    /** Request dialect for provider-specific OpenAI-compatible differences. */
    compatibility?: "openai" | "deepinfra" | "openrouter";
    /** Include streamed usage. Disable for compatible endpoints that reject stream_options. Defaults to true. */
    includeUsage?: boolean;
    /** @deprecated OpenAI-only extension; not sent to DeepInfra or OpenRouter. */
    promptCacheKey?: string;
  };
  storage?: {
    type?: "sqlite" | "postgres";
    filename?: string;
    connectionString?: string;
    /** PostgreSQL only: most connections this instance's pool opens (pg's default is 10). Keep it small on serverless hosts, where every copy has its own pool. */
    max?: number;
  };
  branding?: Branding;
  capabilities?: Capabilities;
  context?: ContextLimits;
  personalization?: PersonalizationOptions;
  tools?: ChatbotTool[];
  maxToolCallsPerTurn?: number;
  toolTimeoutMs?: number;
  identity?: IdentityResolver;
  anonymous?: boolean;
  allowedOrigins?: string[];
  rateLimit?: { requests: number; windowMs: number };
  /**
   * Screens user text before the model or storage sees it: every chat message and every memory
   * or preference update the user writes. Return { allow: false, reply } to answer with `reply` instead (the user's text
   * is not kept in history; a refused memory is rejected with 422 input_rejected). A guard that
   * throws fails closed with 503 guard_unavailable.
   */
  inputGuard?: InputGuard;
  /**
   * "before" (default): the guard decides, then the model is called. "parallel": both start at once
   * and nothing from the model is read or sent (and no tool runs) until the guard allows, hiding the
   * guard's latency; a refusal aborts the model request.
   */
  inputGuardTiming?: "before" | "parallel";
  onEvent?: (event: ChatbotEvent) => void | Promise<void>;
};

/**
 * content is the whole message, attached files included. When files are attached, typed is what the
 * user wrote and documents is each file's text, for guards that screen a user's own material
 * differently from their request. When images are attached, images holds each one's bytes, so a
 * guard can screen what the model would see in them; content carries no trace of the images.
 */
export type InputGuardContext = { identity: UserIdentity; content: string; kind: "message" | "memory" | "preferences"; conversationId?: string; typed?: string; documents?: Array<{ name: string; text: string }>; images?: Array<{ mime: string; bytes: Buffer }> };
export type InputGuardResult = { allow: true } | { allow: false; reply: string };
export type InputGuard = (context: InputGuardContext) => InputGuardResult | Promise<InputGuardResult>;

export type ChatbotEvent = { type: string; instanceId: string; userId?: string; at: string; data?: Record<string, unknown> };
export type WidgetConfig = { branding: Required<Pick<Branding, "name" | "greeting" | "theme" | "placement" | "width" | "height">> & Branding; capabilities: { images: boolean; documents: boolean; documentTypes?: string[]; voiceInput: boolean; voiceOutput: boolean; suggestions: boolean; richResponses: boolean; suggestionCount?: number; voiceInputMaxSeconds?: number } };
export type Chatbot = {
  ready: Promise<void>;
  handle(request: Request): Promise<Response>;
  /** Delete everything stored for a user (conversations, memories, preferences, profile), e.g. when the host deletes the account. */
  deleteUserData(userId: string): Promise<void>;
  close(): Promise<void>;
};
