import { useEffect, useRef, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  ExternalLink,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import {
  AI_PROVIDERS,
  AI_PROVIDER_DEFINITIONS,
  BUILTIN_AI_MODELS,
  createBuiltinModelProfile,
  modelSupportsPdf,
  type AIProvider,
} from "@/config/ai-models";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { Input } from "@/design-system/Input";
import { Label } from "@/design-system/Label";
import { ProviderBadge } from "./ProviderBadge";
import { SecretKeyInput } from "./SecretKeyInput";
import { TaskModelRoutingCard } from "./TaskModelRoutingCard";
import { type DiscoveredModel, ModelProfileForm } from "./ModelProfileForm";

export default function AISettingsView() {
  const { provider: requestedProvider } = useSearch({
    from: "/app/dashboard/ai",
  });
  const t = useTranslations("dashboard.settings.ai.workspace");

  const models = useAIConfigStore((s) => s.models);
  const textModelId = useAIConfigStore((s) => s.textModelId);
  const pdfModelId = useAIConfigStore((s) => s.pdfModelId);
  const saveModel = useAIConfigStore((s) => s.saveModel);
  const assignModel = useAIConfigStore((s) => s.assignModel);
  const deleteModel = useAIConfigStore((s) => s.deleteModel);

  const [provider, setProvider] = useState<AIProvider>(() => {
    if (requestedProvider) return requestedProvider;
    const assigned = models.find((m) => m.id === textModelId);
    return assigned?.provider ?? models[0]?.provider ?? "openai";
  });

  const [discovered, setDiscovered] = useState<DiscoveredModel[]>([]);
  const [fetching, setFetching] = useState(false);
  const [listExpanded, setListExpanded] = useState(false);
  const fetchEpoch = useRef(0);
  const fetchAbort = useRef<AbortController | null>(null);

  const readKey = (p: AIProvider) =>
    models.find((m) => m.provider === p && m.apiKey.trim())?.apiKey ??
    models.find((m) => m.provider === p)?.apiKey ??
    "";

  const readBaseUrl = (p: AIProvider) => {
    const official = AI_PROVIDER_DEFINITIONS[p].baseUrl;
    return (
      models.find(
        (m) => m.provider === p && m.baseUrl.trim() && m.baseUrl !== official,
      )?.baseUrl ??
      models.find((m) => m.provider === p && m.baseUrl.trim())?.baseUrl ??
      official
    );
  };

  const syncProviderProfiles = (
    p: AIProvider,
    apiKey: string,
    baseUrl = readBaseUrl(p),
  ) => {
    const builtins = BUILTIN_AI_MODELS[p];
    const existingList = models.filter((m) => m.provider === p);

    for (const entry of builtins) {
      const match = existingList.find((prof) => prof.model === entry.id);
      saveModel(
        match
          ? {
              ...match,
              name: entry.name,
              apiKey,
              baseUrl,
              protocol: entry.protocol ?? AI_PROVIDER_DEFINITIONS[p].protocol,
              supportsPdf: entry.supportsPdf,
            }
          : { ...createBuiltinModelProfile(p, entry, apiKey), baseUrl },
      );
    }

    for (const prof of existingList) {
      if (!builtins.some((entry) => entry.id === prof.model)) {
        saveModel({ ...prof, apiKey, baseUrl });
      }
    }
  };

  useEffect(() => {
    for (const p of AI_PROVIDERS) {
      const apiKey = readKey(p);
      const baseUrl = readBaseUrl(p);
      if (
        apiKey &&
        BUILTIN_AI_MODELS[p].some(
          (entry) =>
            !models.some(
              (prof) =>
                prof.provider === p &&
                prof.model === entry.id &&
                prof.baseUrl === baseUrl,
            ),
        )
      ) {
        syncProviderProfiles(p, apiKey, baseUrl);
      }
    }
  }, [models]);

  const activeKey = readKey(provider);
  const activeDef = AI_PROVIDER_DEFINITIONS[provider];
  const activeBaseUrl = readBaseUrl(provider);

  useEffect(() => {
    fetchEpoch.current += 1;
    fetchAbort.current?.abort();
    fetchAbort.current = null;
    setDiscovered([]);
    setListExpanded(false);
    setFetching(false);
    return () => {
      fetchEpoch.current += 1;
      fetchAbort.current?.abort();
      fetchAbort.current = null;
    };
  }, [provider, activeKey, activeBaseUrl]);

  const builtinProfiles = BUILTIN_AI_MODELS[provider].map((model) => ({
    model,
    profile: {
      ...(models.find(
        (prof) => prof.provider === provider && prof.model === model.id,
      ) ?? createBuiltinModelProfile(provider, model, activeKey)),
      apiKey: activeKey,
      baseUrl: activeBaseUrl,
    },
  }));

  const customProfiles = models.filter(
    (prof) =>
      prof.provider === provider &&
      !BUILTIN_AI_MODELS[provider].some((m) => m.id === prof.model) &&
      Boolean(prof.model.trim()),
  );

  const handleFetchModels = async () => {
    if (!activeKey.trim()) {
      toast.error(t("fetchModels.noKey"));
      return;
    }
    const epoch = ++fetchEpoch.current;
    fetchAbort.current?.abort();
    const controller = new AbortController();
    fetchAbort.current = controller;
    setFetching(true);
    setDiscovered([]);
    setListExpanded(false);

    try {
      const response = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey: activeKey,
          baseUrl: activeBaseUrl,
        }),
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => null)) as {
        models?: DiscoveredModel[];
        code?: string;
      } | null;
      if (fetchEpoch.current !== epoch) return;

      if (!response.ok || !Array.isArray(payload?.models)) {
        toast.error(
          payload?.code &&
            typeof t.raw(`fetchModels.errors.${payload.code}`) === "string"
            ? t(`fetchModels.errors.${payload.code}`)
            : t("fetchModels.failed"),
        );
        return;
      }

      setDiscovered(payload.models);
      setListExpanded(true);
      toast[payload.models.length ? "success" : "info"](
        t(payload.models.length ? "fetchModels.success" : "fetchModels.empty"),
      );
    } catch (err) {
      if (fetchEpoch.current !== epoch) return;
      if (err instanceof Error && err.name === "AbortError") return;
      toast.error(t("fetchModels.failed"));
    } finally {
      if (fetchEpoch.current === epoch) {
        fetchAbort.current = null;
        setFetching(false);
      }
    }
  };

  const handleAddCustomModel = (modelId: string) => {
    saveModel({
      id: `custom:${provider}:${modelId}`,
      provider,
      name: "",
      apiKey: activeKey,
      model: modelId,
      baseUrl: activeBaseUrl,
      protocol: AI_PROVIDER_DEFINITIONS[provider].protocol,
      supportsPdf: modelSupportsPdf(provider, modelId),
    });
    toast.success(t("fetchModels.added"));
  };

  const configuredProviders = AI_PROVIDERS.filter((p) =>
    readKey(p).trim(),
  ).length;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6">
      <header className="mb-8">
        <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-white/60 px-3 py-1.5 text-xs text-muted-foreground dark:bg-secondary/50">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                configuredProviders > 0
                  ? "bg-emerald-500"
                  : "bg-muted-foreground/40",
              )}
            />
            <span>
              {configuredProviders > 0
                ? t("configuredProviders", {
                    count: configuredProviders,
                    total: AI_PROVIDERS.length,
                  })
                : t("noConfiguredProviders")}
            </span>
          </div>
        </div>
      </header>

      <TaskModelRoutingCard
        models={models}
        textModelId={textModelId}
        pdfModelId={pdfModelId}
        onAssign={(task, id) => {
          assignModel(task, id);
          toast.success(t("assignmentSaved"));
        }}
      />

      <section className="mt-6 overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-[0_1px_2px_rgba(28,28,24,0.025),0_8px_24px_rgba(28,28,24,0.025)] dark:bg-card">
        <div className="grid min-h-[560px] grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="min-w-0 border-b border-border/60 bg-background/80 p-3 md:border-b-0 md:border-r md:p-4">
            <div className="flex gap-1 overflow-x-auto md:block md:space-y-1">
              {AI_PROVIDERS.map((item) => {
                const configured = Boolean(readKey(item).trim());
                const active = item === provider;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setProvider(item);
                      setDiscovered([]);
                      setListExpanded(false);
                    }}
                    className={cn(
                      "group relative flex w-48 shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none md:w-full",
                      active
                        ? "border border-border/70 bg-white text-foreground shadow-[0_1px_2px_rgba(28,28,24,0.04),0_3px_8px_rgba(28,28,24,0.035)] dark:bg-secondary"
                        : "border border-transparent text-foreground/75 hover:bg-secondary/50 hover:text-foreground",
                    )}
                  >
                    <ProviderBadge provider={item} compact />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between">
                        <span
                          className={cn(
                            "truncate text-sm",
                            active ? "font-semibold" : "font-medium",
                          )}
                        >
                          {t(`providers.${item}`)}
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                        )}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full transition-all",
                            configured
                              ? "bg-emerald-500"
                              : "bg-muted-foreground/30",
                          )}
                        />
                        <span className="text-[11px] text-muted-foreground">
                          {t(configured ? "configured" : "incomplete")}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="min-w-0 p-6 sm:p-8">
            <div
              data-testid="provider-header"
              className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-6"
            >
              <div className="flex items-center gap-3.5">
                <ProviderBadge provider={provider} />
                <h2 className="font-sans text-xl font-semibold tracking-tight text-foreground">
                  {t(`providers.${provider}`)}
                </h2>
              </div>

              <a
                href={activeDef.keyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-white/70 px-3 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/20 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-secondary/50"
              >
                <span>{t("getKey")}</span>
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            </div>

            <div className="mt-6 space-y-3">
              <SecretKeyInput
                key={provider}
                id="provider-key"
                value={activeKey}
                onChange={(val) => syncProviderProfiles(provider, val)}
              />

              {provider === "openai" && (
                <details className="group rounded-lg border border-border/60 bg-background/50 p-3.5">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      {activeBaseUrl === activeDef.baseUrl
                        ? t("compatibleService")
                        : t("customEndpointActive")}
                    </span>
                    <ChevronDown className="ml-auto h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none" />
                  </summary>
                  <div className="mt-3 space-y-2 border-t border-border/40 pt-3">
                    <Label
                      htmlFor="provider-endpoint"
                      className="text-xs text-foreground"
                    >
                      {t("apiEndpoint")}
                    </Label>
                    <Input
                      id="provider-endpoint"
                      value={activeBaseUrl}
                      onChange={(e) =>
                        syncProviderProfiles(
                          provider,
                          activeKey,
                          e.target.value,
                        )
                      }
                      placeholder="https://api.openai.com/v1"
                      className="h-10 rounded-lg border-border/80 bg-background/70 font-mono text-xs shadow-[inset_0_1px_2px_rgba(28,28,24,0.03)] transition-[background-color,border-color,box-shadow] duration-150 hover:border-foreground/25 focus-visible:border-foreground/30 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-foreground/10 focus-visible:ring-offset-0 motion-reduce:transition-none"
                    />
                  </div>
                </details>
              )}
            </div>

            <ModelProfileForm
              provider={provider}
              models={models}
              builtinProfiles={builtinProfiles}
              customProfiles={customProfiles}
              textModelId={textModelId}
              pdfModelId={pdfModelId}
              fetchedModels={discovered}
              fetchingModels={fetching}
              modelListOpen={listExpanded}
              onToggleList={() => setListExpanded((prev) => !prev)}
              onFetchModels={() => void handleFetchModels()}
              onAddCustomModel={handleAddCustomModel}
              onDeleteModel={deleteModel}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
