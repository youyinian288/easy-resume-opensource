import React, { useState } from "react";
import { Calendar, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResumeStore } from "@/store/useResumeStore";
import {
  JP_RIREKISHO_PRESETS,
  JP_SHOKUMU_FORMATS,
  type JpCalendarMode,
  type JpRirekishoPreset,
  type JpShokumuFormat,
} from "@/types/resume";
import { lookupJapanesePostalCode } from "@/lib/jpHelpers";
import { JpTargetCompanyMismatchAlert } from "./JpTargetCompanyMismatchAlert";

const JapaneseToolsCard: React.FC = () => {
  const t = useTranslations("jpTools.editor");
  const activeResume = useResumeStore((state) => state.activeResume);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );
  const setTemplate = useResumeStore((state) => state.setTemplate);
  const [postalInput, setPostalInput] = useState("");

  if (!activeResume) return null;

  const { basic, globalSettings, templateId } = activeResume;
  const preset: JpRirekishoPreset = globalSettings?.jpRirekishoPreset || "mhlw";
  const calendarMode: JpCalendarMode = globalSettings?.jpCalendarMode || "seireki";
  const shokumuFormat: JpShokumuFormat =
    globalSettings?.jpShokumuFormat || "reverse-chronological";

  const handlePostalLookup = () => {
    const result = lookupJapanesePostalCode(postalInput);
    if (!result) {
      toast.error(t("postalInvalid"));
      return;
    }
    updateBasicInfo({
      location: result.fullAddress,
      addressFurigana: result.fullKana,
    });
    toast.success(
      t("postalFilled", {
        address: `${result.prefecture}${result.city}`,
      })
    );
  };

  const getLocalTodayIso = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  return (
    <div className="bg-card rounded-xl p-3.5 border border-border space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{t("heading")}</span>
        </h3>
      </div>

      <JpTargetCompanyMismatchAlert compact />

      {/* Quick switch between Rirekisho & Shokumukeirekisho with shared data */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          variant={templateId === "jp-rirekisho" ? "default" : "outline"}
          className="min-w-0 w-full h-auto min-h-8 py-1.5 px-2 whitespace-normal text-center leading-tight text-xs"
          onClick={() => setTemplate("jp-rirekisho")}
        >
          {t("switchRirekisho")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={templateId === "jp-shokumukeirekisho" ? "default" : "outline"}
          className="min-w-0 w-full h-auto min-h-8 py-1.5 px-2 whitespace-normal text-center leading-tight text-xs"
          onClick={() => setTemplate("jp-shokumukeirekisho")}
        >
          {t("switchShokumu")}
        </Button>
      </div>

      {/* Calendar unified switch: Seireki vs Wareki */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>{t("calendarLabel")}</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            size="sm"
            variant={calendarMode === "seireki" ? "default" : "outline"}
            className="min-w-0 w-full h-auto min-h-8 py-1.5 px-2 whitespace-normal text-center leading-tight text-xs"
            onClick={() => updateGlobalSettings({ jpCalendarMode: "seireki" })}
          >
            {t("calendarSeireki")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={calendarMode === "wareki" ? "default" : "outline"}
            className="min-w-0 w-full h-auto min-h-8 py-1.5 px-2 whitespace-normal text-center leading-tight text-xs"
            onClick={() => updateGlobalSettings({ jpCalendarMode: "wareki" })}
          >
            {t("calendarWareki")}
          </Button>
        </div>
      </div>

      {/* Rirekisho scenario preset */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          {t("presetLabel")}
        </label>
        <Select
          value={preset}
          onValueChange={(value) => {
            const nextPreset = value as JpRirekishoPreset;
            updateGlobalSettings({ jpRirekishoPreset: nextPreset });
            if (
              preset === "no-photo" &&
              nextPreset !== "no-photo" &&
              basic.photoConfig?.visible === false
            ) {
              updateBasicInfo({
                photoConfig: {
                  ...basic.photoConfig,
                  visible: true,
                },
              });
            }
          }}
        >
          <SelectTrigger className="border border-input bg-background text-xs h-9 w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            {JP_RIREKISHO_PRESETS.map((key) => (
              <SelectItem key={key} value={key} className="text-xs">
                {t(`presets.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Shokumukeirekisho format switch */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          {t("shokumuFormatLabel")}
        </label>
        <Select
          value={shokumuFormat}
          onValueChange={(value) =>
            updateGlobalSettings({ jpShokumuFormat: value as JpShokumuFormat })
          }
        >
          <SelectTrigger className="border border-input bg-background text-xs h-9 w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            {JP_SHOKUMU_FORMATS.map((key) => (
              <SelectItem key={key} value={key} className="text-xs">
                {t(`shokumuFormats.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Postal code offline auto-fill */}
      <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/30 p-2.5">
        <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>{t("postalLabel")}</span>
        </label>
        <div className="flex gap-2 min-w-0">
          <Input
            value={postalInput}
            onChange={(e) => setPostalInput(e.target.value)}
            placeholder={t("postalPlaceholder")}
            className="h-8 text-xs min-w-0 flex-1"
            maxLength={8}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-8 text-xs shrink-0"
            onClick={handlePostalLookup}
          >
            {t("postalAction")}
          </Button>
        </div>
      </div>

      {/* Core MHLW fields */}
      <div className="space-y-2.5">
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-medium text-muted-foreground">
            {t("furiganaLabel")}
          </label>
          <Input
            value={basic.furigana ?? ""}
            placeholder={t("furiganaPlaceholder")}
            className="h-8 text-xs w-full min-w-0"
            onChange={(e) => updateBasicInfo({ furigana: e.target.value })}
          />
        </div>
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-medium text-muted-foreground">
            {t("submissionDateLabel")}
          </label>
          <div className="flex items-center gap-1.5 min-w-0">
            <Input
              type="date"
              value={basic.submissionDate ?? ""}
              className="h-8 text-xs min-w-0 flex-1"
              onChange={(e) => updateBasicInfo({ submissionDate: e.target.value })}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 px-2 text-[11px] shrink-0"
              onClick={() => updateBasicInfo({ submissionDate: getLocalTodayIso() })}
            >
              {t("today")}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="space-y-1 min-w-0">
          <label className="text-xs font-medium text-muted-foreground">
            {t("genderLabel")}
          </label>
          <Select
            value={basic.gender || "unset"}
            onValueChange={(value) =>
              updateBasicInfo({
                gender:
                  value === "unset"
                    ? ""
                    : (value as "male" | "female" | "other"),
              })
            }
          >
            <SelectTrigger className="border border-input bg-background text-xs h-8 w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              <SelectItem value="unset" className="text-xs">
                {t("genderUnset")}
              </SelectItem>
              <SelectItem value="male" className="text-xs">
                {t("genderMale")}
              </SelectItem>
              <SelectItem value="female" className="text-xs">
                {t("genderFemale")}
              </SelectItem>
              <SelectItem value="other" className="text-xs">
                {t("genderOther")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1 min-w-0">
          <label className="text-xs font-medium text-muted-foreground">
            {t("addressFuriganaLabel")}
          </label>
          <Input
            value={basic.addressFurigana ?? ""}
            placeholder={t("addressFuriganaPlaceholder")}
            className="h-8 text-xs w-full min-w-0"
            onChange={(e) => updateBasicInfo({ addressFurigana: e.target.value })}
          />
        </div>
      </div>

      {basic.gender === "other" && (
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            {t("genderCustomLabel")}
          </label>
          <Input
            value={basic.genderCustom ?? ""}
            placeholder={t("genderCustomPlaceholder")}
            className="h-8 text-xs"
            onChange={(e) => updateBasicInfo({ genderCustom: e.target.value })}
          />
        </div>
      )}

      {/* Target company for copy-paste guard & Sofujo */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          {t("targetCompanyLabel")}
        </label>
        <Input
          value={basic.targetCompany ?? ""}
          placeholder={t("targetCompanyPlaceholder")}
          className="h-8 text-xs"
          onChange={(e) => updateBasicInfo({ targetCompany: e.target.value })}
        />
      </div>

      {/* Alternate contact */}
      <div className="space-y-2 rounded-lg border border-border/70 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground">
            {t("altContactSameLabel")}
          </span>
          <Switch
            checked={basic.altContactSameAsCurrent ?? true}
            onCheckedChange={(checked) =>
              updateBasicInfo({ altContactSameAsCurrent: checked })
            }
          />
        </div>
        {!(basic.altContactSameAsCurrent ?? true) && (
          <div className="space-y-2 pt-1">
            <Input
              value={basic.altContactFurigana ?? ""}
              placeholder={t("altContactFuriganaPlaceholder")}
              className="h-8 text-xs"
              onChange={(e) =>
                updateBasicInfo({ altContactFurigana: e.target.value })
              }
            />
            <Input
              value={basic.altContactLocation ?? ""}
              placeholder={t("altContactLocationPlaceholder")}
              className="h-8 text-xs"
              onChange={(e) =>
                updateBasicInfo({ altContactLocation: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={basic.altContactPhone ?? ""}
                placeholder={t("altContactPhonePlaceholder")}
                className="h-8 text-xs w-full min-w-0"
                onChange={(e) =>
                  updateBasicInfo({ altContactPhone: e.target.value })
                }
              />
              <Input
                value={basic.altContactEmail ?? ""}
                placeholder={t("altContactEmailPlaceholder")}
                className="h-8 text-xs w-full min-w-0"
                onChange={(e) =>
                  updateBasicInfo({ altContactEmail: e.target.value })
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Rirekisho Motivation & Personal Requests */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          {t("motivationLabel")}
        </label>
        <Textarea
          rows={3}
          value={basic.motivation ?? ""}
          placeholder={t("motivationPlaceholder")}
          className="text-xs"
          onChange={(e) => updateBasicInfo({ motivation: e.target.value })}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          {t("personalRequestsLabel")}
        </label>
        <Textarea
          rows={2}
          value={
            basic.personalRequests !== undefined
              ? basic.personalRequests
              : t("personalRequestsDefault")
          }
          placeholder={t("personalRequestsDefault")}
          className="text-xs"
          onChange={(e) => updateBasicInfo({ personalRequests: e.target.value })}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">
          {t("shokumuSelfPrLabel")}
        </label>
        <Textarea
          rows={3}
          value={basic.shokumuSelfPr ?? ""}
          placeholder={t("shokumuSelfPrPlaceholder")}
          className="text-xs"
          onChange={(e) => updateBasicInfo({ shokumuSelfPr: e.target.value })}
        />
      </div>

      {/* Scenario-specific fields */}
      {preset === "shinsotsu" && (
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            {t("seminarLabel")}
          </label>
          <Textarea
            rows={3}
            value={basic.seminarTopic ?? ""}
            placeholder={t("seminarPlaceholder")}
            className="text-xs"
            onChange={(e) => updateBasicInfo({ seminarTopic: e.target.value })}
          />
        </div>
      )}

      {preset === "arbeit" && (
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            {t("shiftLabel")}
          </label>
          <Textarea
            rows={2}
            value={basic.shiftAvailability ?? ""}
            placeholder={t("shiftPlaceholder")}
            className="text-xs"
            onChange={(e) => updateBasicInfo({ shiftAvailability: e.target.value })}
          />
        </div>
      )}

      {preset === "foreigner" && (
        <div className="space-y-2.5 rounded-lg border border-primary/25 bg-primary/5 p-3">
          <div className="text-xs font-semibold text-foreground">
            {t("foreignerHeading")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              value={basic.nationality ?? ""}
              placeholder={t("nationalityPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ nationality: e.target.value })}
            />
            <Input
              value={basic.commonName ?? ""}
              placeholder={t("commonNamePlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ commonName: e.target.value })}
            />
            <Input
              value={basic.visaStatus ?? ""}
              placeholder={t("visaStatusPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ visaStatus: e.target.value })}
            />
            <Input
              value={basic.visaExpiry ?? ""}
              placeholder={t("visaExpiryPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ visaExpiry: e.target.value })}
            />
            <Input
              value={basic.japaneseLevel ?? ""}
              placeholder={t("japaneseLevelPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ japaneseLevel: e.target.value })}
            />
            <Input
              value={basic.visaSponsorNeeded ?? ""}
              placeholder={t("visaSponsorPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) =>
                updateBasicInfo({ visaSponsorNeeded: e.target.value })
              }
            />
          </div>
        </div>
      )}

      {preset === "jis-legacy" && (
        <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          <div className="text-xs font-medium text-amber-900 dark:text-amber-200">
            {t("legacyJisNotice")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              value={basic.nearestStation ?? ""}
              placeholder={t("nearestStationPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ nearestStation: e.target.value })}
            />
            <Input
              value={basic.commuteTime ?? ""}
              placeholder={t("commuteTimePlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ commuteTime: e.target.value })}
            />
            <Input
              value={basic.dependentsCount ?? ""}
              placeholder={t("dependentsPlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) =>
                updateBasicInfo({ dependentsCount: e.target.value })
              }
            />
            <Input
              value={basic.hasSpouse ?? ""}
              placeholder={t("spousePlaceholder")}
              className="h-8 text-xs bg-background w-full min-w-0"
              onChange={(e) => updateBasicInfo({ hasSpouse: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default JapaneseToolsCard;
