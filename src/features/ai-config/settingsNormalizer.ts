import {
  AI_PROVIDERS,
  AI_PROVIDER_DEFINITIONS,
  BUILTIN_AI_MODELS,
  canModelParsePdf,
  createModelProfile,
  modelSupportsPdf,
  type AIModelProfile,
  type AIProvider,
  type AISettingsData,
} from "@/config/ai-models";

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

const isKnownProvider = (value: unknown): value is AIProvider =>
  AI_PROVIDERS.some((p) => p === value);

function isOfficialDeepSeekEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.origin === "https://api.deepseek.com" &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash &&
      ["", "/v1"].includes(parsed.pathname.replace(/\/+$/, ""))
    );
  } catch {
    return false;
  }
}

/** Consolidate deprecated DeepSeek Flash aliases while keeping distinct user keys separate. */
function consolidateOfficialDeepSeekFlash(state: AISettingsData): AISettingsData {
  const canonicalFlash = BUILTIN_AI_MODELS.deepseek.find(
    (m) => m.id === "deepseek-flash",
  )!;
  const legacyLabels: Record<string, string> = {
    "deepseek-v4-flash": "DeepSeek V4 Flash",
    "deepseek-v4-flash-vision-exp": "DeepSeek V4 Vision",
  };

  const mergedModels: AIModelProfile[] = [];
  const remappedIds = new Map<string, string>();
  const seenFlashKeys = new Map<string, AIModelProfile>();

  for (const item of state.models) {
    let current = item;
    if (
      item.provider === "deepseek" &&
      isOfficialDeepSeekEndpoint(item.baseUrl)
    ) {
      if (Object.hasOwn(legacyLabels, item.model)) {
        current = {
          ...item,
          model: canonicalFlash.id,
          name:
            item.name === legacyLabels[item.model]
              ? canonicalFlash.name
              : item.name,
          supportsPdf: canonicalFlash.supportsPdf,
        };
      }
      if (current.model === canonicalFlash.id) {
        const dedupKey = JSON.stringify([
          current.apiKey,
          current.protocol,
          current.name,
        ]);
        const duplicate = seenFlashKeys.get(dedupKey);
        if (duplicate) {
          remappedIds.set(item.id, duplicate.id);
          continue;
        }
        seenFlashKeys.set(dedupKey, current);
      }
    }
    mergedModels.push(current);
    remappedIds.set(item.id, current.id);
  }

  return {
    models: mergedModels,
    textModelId:
      state.textModelId === null ? null : remappedIds.get(state.textModelId) ?? null,
    pdfModelId:
      state.pdfModelId === null ? null : remappedIds.get(state.pdfModelId) ?? null,
  };
}

function sanitizeV2Profiles(raw: Record<string, unknown>): AISettingsData {
  const models: AIModelProfile[] = [];
  for (const item of raw.models as unknown[]) {
    const entry = asRecord(item);
    const id = asString(entry.id);
    if (
      !isKnownProvider(entry.provider) ||
      !id ||
      models.some((m) => m.id === id)
    ) {
      continue;
    }

    const base = createModelProfile(entry.provider, id);
    const protocol =
      AI_PROVIDER_DEFINITIONS[entry.provider].protocols.find(
        (p) => p === entry.protocol,
      ) ?? base.protocol;
    const modelId = asString(entry.model);

    models.push({
      ...base,
      name: asString(entry.name),
      apiKey: asString(entry.apiKey),
      model: modelId,
      baseUrl: asString(entry.baseUrl),
      protocol,
      supportsPdf: modelSupportsPdf(entry.provider, modelId),
    });
  }

  return consolidateOfficialDeepSeekFlash({
    models,
    textModelId: models.find((m) => m.id === raw.textModelId)?.id ?? null,
    pdfModelId:
      models.find((m) => m.id === raw.pdfModelId && canModelParsePdf(m))?.id ??
      null,
  });
}

function importLegacyFlatProfiles(raw: Record<string, unknown>): {
  state: AISettingsData;
  textMap: Map<AIProvider, AIModelProfile>;
} {
  const state: AISettingsData = {
    models: [],
    textModelId: null,
    pdfModelId: null,
  };
  const textMap = new Map<AIProvider, AIModelProfile>();

  for (const provider of ["doubao", "deepseek", "openai", "gemini"] as const) {
    const apiKey = asString(raw[`${provider}ApiKey`]);
    const model = asString(raw[`${provider}ModelId`]);
    const baseUrl = provider === "openai" ? asString(raw.openaiApiEndpoint) : "";
    if (!apiKey && !baseUrl && (!model || model === "gemini-flash-latest")) {
      continue;
    }

    const profile = createModelProfile(provider, `migrated-${provider}`);
    profile.apiKey = apiKey;
    profile.model =
      provider === "deepseek" ? "deepseek-chat" : model || profile.model;
    profile.baseUrl = baseUrl || profile.baseUrl;
    state.models.push(profile);
    textMap.set(provider, profile);
    if (raw.selectedModel === provider) {
      state.textModelId = profile.id;
    }
  }

  return { state, textMap };
}

function mergeLegacyPdfOverrides(
  raw: Record<string, unknown>,
  state: AISettingsData,
  textMap: Map<AIProvider, AIModelProfile>,
): AISettingsData {
  const overrides = asRecord(raw.pdfImportProfiles);

  for (const provider of AI_PROVIDERS) {
    const saved = asRecord(overrides[provider]);
    const inherited = textMap.get(provider);
    const isSelected = (raw.pdfImportProvider ?? "gemini") === provider;
    if (!Object.keys(saved).length && !(isSelected && inherited)) continue;

    const base = createModelProfile(provider, `migrated-pdf-${provider}`);
    const fallbackModel =
      provider === "deepseek"
        ? AI_PROVIDER_DEFINITIONS.deepseek.pdfModel
        : (inherited?.model ?? AI_PROVIDER_DEFINITIONS[provider].pdfModel);
    const modelId = asString(saved.model ?? fallbackModel);

    const candidate: AIModelProfile = {
      ...base,
      apiKey: asString(saved.apiKey ?? inherited?.apiKey),
      model: modelId,
      baseUrl: asString(saved.baseUrl ?? inherited?.baseUrl ?? base.baseUrl),
      protocol:
        AI_PROVIDER_DEFINITIONS[provider].protocols.find(
          (p) => p === saved.protocol,
        ) ?? base.protocol,
      supportsPdf: modelSupportsPdf(provider, modelId),
    };

    const match = state.models.find((m) =>
      (["provider", "protocol", "apiKey", "model", "baseUrl"] as const).every(
        (key) => m[key] === candidate[key],
      ),
    );
    if (match) {
      match.supportsPdf = modelSupportsPdf(match.provider, match.model);
    } else {
      state.models.push(candidate);
    }
    if (isSelected) {
      state.pdfModelId = match?.id ?? candidate.id;
    }
  }

  return state;
}

export function migrateAISettings(value: unknown): AISettingsData {
  const raw = asRecord(value);
  if (Array.isArray(raw.models)) {
    return sanitizeV2Profiles(raw);
  }
  const { state, textMap } = importLegacyFlatProfiles(raw);
  return consolidateOfficialDeepSeekFlash(
    mergeLegacyPdfOverrides(raw, state, textMap),
  );
}
