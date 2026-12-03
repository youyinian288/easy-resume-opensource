import React from "react";
import { AnimatePresence, motion, Reorder } from "framer-motion";
import { Eye, EyeOff, GripVertical, Trash2, Underline } from "lucide-react";
import type { BasicFieldType, BasicInfo } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { Button } from "@/design-system/Button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/design-system/Tooltip";
import FormField from "../FormField";
import IconPicker from "../IconPicker";

interface StandardFieldRowProps {
  field: BasicFieldType;
  value: string;
  icon: string;
  label: string;
  emailUnderline?: boolean;
  emailUnderlineLabel?: string;
  onChangeValue: (key: BasicFieldType["key"], value: string) => void;
  onChangeIcon: (key: BasicFieldType["key"], icon: string) => void;
  onToggleEmailUnderline?: () => void;
  onToggleVisible: (fieldId: string, visible: boolean) => void;
  onRemove: (fieldId: string) => void;
  onCommitOrder: () => void;
}

const StandardFieldRow = React.memo(function StandardFieldRow({
  field,
  value,
  icon,
  label,
  emailUnderline,
  emailUnderlineLabel,
  onChangeValue,
  onChangeIcon,
  onToggleEmailUnderline,
  onToggleVisible,
  onRemove,
  onCommitOrder,
}: StandardFieldRowProps) {
  const locked = field.key === "name" || field.key === "title";

  return (
    <Reorder.Item
      value={field}
      id={field.id}
      className="group list-none touch-none"
      dragListener={!locked}
      onDragEnd={onCommitOrder}
    >
      <motion.div
        initial={{ opacity: 0, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 50, mass: 1 }}
        className={cn(
          "flex items-center gap-2 rounded-lg bg-card px-3 py-4 transition-all duration-200",
          !field.visible && "opacity-75",
        )}
      >
        {!locked && (
          <div className="shrink-0">
            <GripVertical className="h-5 w-5 cursor-grab text-muted-foreground transition-colors duration-200 hover:text-foreground active:cursor-grabbing" />
          </div>
        )}

        <div className="flex min-w-0 flex-1 items-center">
          {!locked && (
            <IconPicker
              value={icon}
              onChange={(nextIcon) => onChangeIcon(field.key, nextIcon)}
            />
          )}
          <div className="ml-1 w-14 shrink-0 text-sm font-medium text-foreground">
            {label}
          </div>
          <div className="relative min-w-0 flex-1">
            <FormField
              label=""
              value={value}
              onChange={(next) => onChangeValue(field.key, next)}
              placeholder={`请输入${field.label}`}
              type={field.type}
              className={field.key === "email" ? "pr-12" : undefined}
            />
            {field.key === "email" && (
              <div
                className="absolute right-1 top-1/2 flex h-5 -translate-y-1/2 items-center border-l border-border pl-1"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={emailUnderlineLabel}
                        aria-pressed={emailUnderline ?? false}
                        className="h-7 w-7 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"
                        onClick={onToggleEmailUnderline}
                      >
                        <Underline className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent
                      side="top"
                      className="border-0 bg-foreground px-2 py-1 text-xs text-background"
                    >
                      {emailUnderlineLabel}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 px-2 text-neutral-500 hover:text-neutral-700 dark:text-muted-foreground dark:hover:text-foreground"
            onClick={() => onToggleVisible(field.id, !field.visible)}
          >
            {field.visible ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
          {!locked && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 px-2 text-neutral-500 hover:text-red-600 dark:text-muted-foreground dark:hover:text-red-400"
              onClick={() => onRemove(field.id)}
            >
              <Trash2 className="h-4 w-4 text-red-400" />
            </Button>
          )}
        </div>
      </motion.div>
    </Reorder.Item>
  );
});

export interface StandardFieldsEditorProps {
  fields: BasicFieldType[];
  basic?: BasicInfo;
  onReorder: (next: BasicFieldType[]) => void;
  onCommitReorder: () => void;
  onChangeValue: (key: BasicFieldType["key"], value: string) => void;
  onChangeIcon: (key: BasicFieldType["key"], icon: string) => void;
  onToggleEmailUnderline: () => void;
  onToggleVisible: (fieldId: string, visible: boolean) => void;
  onRemove: (fieldId: string) => void;
}

export function StandardFieldsEditor({
  fields,
  basic,
  onReorder,
  onCommitReorder,
  onChangeValue,
  onChangeIcon,
  onToggleEmailUnderline,
  onToggleVisible,
  onRemove,
}: StandardFieldsEditorProps) {
  const t = useTranslations("workbench.basicPanel");

  return (
    <div className="space-y-3">
      <h3 className="px-1 font-medium text-neutral-900 dark:text-foreground">
        {t("basicField")}
      </h3>
      <AnimatePresence mode="popLayout">
        <Reorder.Group
          axis="y"
          as="div"
          values={fields}
          onReorder={onReorder}
          className="space-y-3"
        >
          {fields.map((field) => (
            <StandardFieldRow
              key={field.id}
              field={field}
              value={(basic?.[field.key] as string) ?? ""}
              icon={basic?.icons?.[field.key] || "User"}
              label={t(`basicFields.${field.key}`)}
              emailUnderline={
                field.key === "email"
                  ? (basic?.emailUnderline ?? false)
                  : undefined
              }
              emailUnderlineLabel={
                field.key === "email" ? t("emailUnderline") : undefined
              }
              onChangeValue={onChangeValue}
              onChangeIcon={onChangeIcon}
              onToggleEmailUnderline={
                field.key === "email" ? onToggleEmailUnderline : undefined
              }
              onToggleVisible={onToggleVisible}
              onRemove={onRemove}
              onCommitOrder={onCommitReorder}
            />
          ))}
        </Reorder.Group>
      </AnimatePresence>
    </div>
  );
}
