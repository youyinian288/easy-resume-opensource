import { CustomFieldType } from "@/types/resume";
import { getProjectLinkHref } from "@/lib/projectLink";

const trim = (value?: string) => value?.trim() || "";

export const getCustomFieldDisplayText = (
  field: Pick<CustomFieldType, "label" | "value" | "displayLabel">
) => {
  const label = trim(field.label);
  const value = trim(field.value);

  if (field.displayLabel) {
    return label || value;
  }

  return value;
};

export const shouldShowCustomFieldLabelPrefix = (
  field: Pick<CustomFieldType, "label" | "displayLabel">
) => {
  return !field.displayLabel && Boolean(trim(field.label));
};

const URL_LIKE_CUSTOM_FIELD_REGEX =
  /^(?:https?:\/\/\S+|(?:www\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}(?:[/?#]\S*)?)$/i;

export const isUrlLikeCustomFieldValue = (value?: string): boolean => {
  const trimmed = trim(value);
  if (!trimmed || /\s/.test(trimmed) || trimmed.includes("@")) return false;
  return URL_LIKE_CUSTOM_FIELD_REGEX.test(trimmed);
};

export const getCustomFieldHref = (
  field: Pick<CustomFieldType, "value" | "displayLabel">
) => {
  if (field.displayLabel) {
    return getProjectLinkHref(field.value);
  }
  if (isUrlLikeCustomFieldValue(field.value)) {
    return getProjectLinkHref(field.value);
  }
  return null;
};
