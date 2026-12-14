import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminSystemSettingsApi } from "../api/adminSystemSettingsApi";
import { extractApiErrorMessage } from "../lib/errorMessage";

interface UseConfigEditorOptions {
  configKey: string;
  defaultValue: Record<string, unknown>;
}

interface UseConfigEditorResult {
  config: Record<string, unknown>;
  isLoading: boolean;
  error: string | null;
  saveConfig: (newConfig: Record<string, unknown>) => Promise<void>;
  refreshConfig: () => Promise<void>;
}

const ARRAY_WRAPPER_BY_KEY: Record<string, string> = {
  "number-peg.definitions": "pegs",
};

function normalizeConfigShape(
  configKey: string,
  parsedValue: unknown,
  defaultValue: Record<string, unknown>,
): Record<string, unknown> {
  if (configKey === "support.help_faq") {
    if (!parsedValue || typeof parsedValue !== "object" || Array.isArray(parsedValue)) {
      return defaultValue;
    }

    const source = parsedValue as Record<string, unknown>;
    const defaultFaqItems = Array.isArray(defaultValue.faqItems)
      ? defaultValue.faqItems.filter(
          (item): item is Record<string, unknown> =>
            !!item && typeof item === "object" && !Array.isArray(item),
        )
      : [];
    const faqItems = Array.isArray(source.faqItems)
      ? source.faqItems.map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) {
            return item;
          }

          const itemRecord = item as Record<string, unknown>;
          const matchingDefault = defaultFaqItems.find(
            (defaultItem) => defaultItem.question === itemRecord.question,
          );

          return matchingDefault ? { ...matchingDefault, ...itemRecord } : itemRecord;
        })
      : defaultValue.faqItems;

    const defaultSupport =
      defaultValue.support &&
      typeof defaultValue.support === "object" &&
      !Array.isArray(defaultValue.support)
        ? (defaultValue.support as Record<string, unknown>)
        : {};
    const sourceSupport =
      source.support &&
      typeof source.support === "object" &&
      !Array.isArray(source.support)
        ? (source.support as Record<string, unknown>)
        : {};

    return {
      ...defaultValue,
      ...source,
      faqItems,
      support: { ...defaultSupport, ...sourceSupport },
    };
  }

  if (configKey === "number-peg.definitions") {
    if (!parsedValue || typeof parsedValue !== "object" || Array.isArray(parsedValue)) {
      return defaultValue;
    }

    const source = parsedValue as Record<string, unknown>;
    const defaultPegs = Array.isArray(defaultValue.pegs)
      ? defaultValue.pegs.filter(
          (item): item is Record<string, unknown> =>
            !!item && typeof item === "object" && !Array.isArray(item),
        )
      : [];
    const pegs = Array.isArray(source.pegs)
      ? source.pegs.map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) {
            return item;
          }

          const itemRecord = item as Record<string, unknown>;
          const matchingDefault = defaultPegs.find(
            (defaultItem) => defaultItem.number === itemRecord.number,
          );

          return matchingDefault ? { ...matchingDefault, ...itemRecord } : itemRecord;
        })
      : defaultValue.pegs;

    return { ...defaultValue, ...source, pegs };
  }

  if (configKey === "ai.credits" || configKey === "premium.subscription") {
    if (parsedValue && typeof parsedValue === "object" && !Array.isArray(parsedValue)) {
      return { ...defaultValue, ...(parsedValue as Record<string, unknown>) };
    }
    return defaultValue;
  }

  if (configKey === "level.configs") {
    if (parsedValue && typeof parsedValue === "object" && !Array.isArray(parsedValue)) {
      const source = parsedValue as Record<string, unknown>;
      const value = Number(source.xpPerLevel);
      const levelTitles = Array.isArray(source.levelTitles) ? source.levelTitles : defaultValue.levelTitles;
      return Number.isFinite(value) && value > 0
        ? { ...defaultValue, xpPerLevel: value, levelTitles }
        : defaultValue;
    }
    return defaultValue;
  }

  if (configKey === "xp.configs") {
    if (parsedValue && typeof parsedValue === "object" && !Array.isArray(parsedValue)) {
      const source = parsedValue as Record<string, unknown>;
      if ("memoryLearnedXp" in source) {
        return {
          perfectRecallBonus: Number(source.perfectRecallBonus ?? 0),
          memoryLearnedXp: Number(source.memoryLearnedXp ?? 0),
          dueReviewXp: Number(source.dueReviewXp ?? 0),
          extraPracticeXp: Number(source.extraPracticeXp ?? 0),
          extraPracticeDailyLimit: Number(source.extraPracticeDailyLimit ?? 0),
        };
      }
    }
    return defaultValue;
  }

  if (Array.isArray(parsedValue)) {
    const wrapperKey = ARRAY_WRAPPER_BY_KEY[configKey];
    if (wrapperKey) {
      return { [wrapperKey]: parsedValue };
    }

    return defaultValue;
  }

  if (parsedValue && typeof parsedValue === "object") {
    return parsedValue as Record<string, unknown>;
  }

  return defaultValue;
}

/**
 * Config editor hook backed by TanStack Query.
 */
export function useConfigEditor({
  configKey,
  defaultValue,
}: UseConfigEditorOptions): UseConfigEditorResult {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => ["config-editor", "system-setting", configKey] as const,
    [configKey],
  );

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      try {
        const setting = await adminSystemSettingsApi.getByKey(configKey);
        if (setting?.value) {
          try {
            const parsedValue = JSON.parse(setting.value) as unknown;
            return normalizeConfigShape(configKey, parsedValue, defaultValue);
          } catch {
            throw new Error("Failed to parse configuration from server");
          }
        }

        return defaultValue;
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404) {
          return defaultValue;
        }

        throw new Error("Failed to load configuration");
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (newConfig: Record<string, unknown>) => {
      const normalized = normalizeConfigShape(configKey, newConfig, defaultValue);
      await adminSystemSettingsApi.upsert({
        key: configKey,
        value: JSON.stringify(normalized),
        description: `Configuration for ${configKey}`,
      });
      return normalized;
    },
    onSuccess: async (savedConfig) => {
      queryClient.setQueryData(queryKey, savedConfig);
      await queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });

  const saveConfig = useCallback(
    async (newConfig: Record<string, unknown>) => {
      await saveMutation.mutateAsync(newConfig);
    },
    [saveMutation],
  );

  const refreshConfig = useCallback(async () => {
    await query.refetch();
  }, [query]);

  const error = useMemo(() => {
    if (saveMutation.error) {
      return extractApiErrorMessage(
        saveMutation.error,
        "Failed to save configuration",
      );
    }

    if (query.error) {
      return extractApiErrorMessage(query.error, "Failed to load configuration");
    }

    return null;
  }, [query.error, saveMutation.error]);

  const config = query.data ?? defaultValue;
  const isLoading =
    query.isLoading || query.isFetching || saveMutation.isPending;

  return { config, isLoading, error, saveConfig, refreshConfig };
}
