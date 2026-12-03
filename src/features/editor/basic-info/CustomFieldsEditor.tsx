import React from "react";
import { AnimatePresence, motion, Reorder } from "framer-motion";
import { Eye, EyeOff, GripVertical, PlusCircle, Trash2 } from "lucide-react";
import type { CustomFieldType } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { Button } from "@/design-system/Button";
import { Switch } from "@/design-system/Switch";
import FormField from "../FormField";
import IconPicker from "../IconPicker";

interface CustomFieldRowProps {
  field: CustomFieldType;
  onUpdate: (field: CustomFieldType) => void;
  onDelete: (id: string) => void;
  onCommitOrder: () => void;
}

const CustomFieldRow = React.memo(function CustomFieldRow({
  field,
  onUpdate,
  onDelete,
  onCommitOrder,
}: CustomFieldRowProps) {
  const t = useTranslations("workbench.basicPanel");

  return (
    <Reorder.Item
      value={field}
      id={field.id}
      className="group list-none touch-none"
      onDragEnd={onCommitOrder}
    >
      <motion.div
        initial={{ opacity: 0, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 50, mass: 1 }}
        className={cn(
          "grid grid-cols-[auto,auto,1fr,1fr,auto,auto] items-center gap-3 rounded-xl border border-border bg-card p-3 transition-all duration-200 hover:border-primary/20",
          !field.visible && "!opacity-60",
        )}
      >
        <div className="flex items-center justify-center">
          <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground transition-colors duration-200 group-hover:text-foreground active:cursor-grabbing" />
        </div>

        <div className="flex items-center justify-center">
          <IconPicker
            value={field.icon}
            onChange={(icon) => onUpdate({ ...field, icon })}
          />
        </div>

        <FormField
          value={field.label ?? ""}
          onChange={(label) => onUpdate({ ...field, label })}
          placeholder={t("customFields.placeholders.label")}
          className="border-border bg-background/50 placeholder-muted-foreground focus:border-primary"
        />

        <FormField
          value={field.value}
          onChange={(value) => onUpdate({ ...field, value })}
          placeholder={t("customFields.placeholders.value")}
          className="border-border bg-background/50 placeholder-muted-foreground focus:border-primary"
        />

        <div className="flex items-center gap-2 whitespace-nowrap">
          <Switch
            checked={field.displayLabel ?? false}
            onCheckedChange={(displayLabel) =>
              onUpdate({ ...field, displayLabel })
            }
          />
          <span className="text-xs text-muted-foreground">
            {t("customFields.displayLabel")}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 px-2 text-muted-foreground hover:text-foreground"
            onClick={() => onUpdate({ ...field, visible: !field.visible })}
          >
            {field.visible ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 px-2 text-neutral-500 hover:text-red-600 dark:text-muted-foreground dark:hover:text-red-400"
            onClick={() => onDelete(field.id)}
          >
            <Trash2 className="h-4 w-4 text-red-400" />
          </Button>
        </div>
      </motion.div>
    </Reorder.Item>
  );
});

export interface CustomFieldsEditorProps {
  fields: CustomFieldType[];
  onReorder: (next: CustomFieldType[]) => void;
  onCommitReorder: () => void;
  onUpdate: (field: CustomFieldType) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

export function CustomFieldsEditor({
  fields,
  onReorder,
  onCommitReorder,
  onUpdate,
  onDelete,
  onAdd,
}: CustomFieldsEditorProps) {
  const t = useTranslations("workbench.basicPanel");

  return (
    <div className="space-y-3">
      <h3 className="px-1 font-medium text-neutral-900 dark:text-foreground">
        {t("customField")}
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
            <CustomFieldRow
              key={field.id}
              field={field}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onCommitOrder={onCommitReorder}
            />
          ))}
        </Reorder.Group>
      </AnimatePresence>
      <Button onClick={onAdd} className="mt-4 w-full">
        <PlusCircle className="mr-2 h-4 w-4" />
        {t("customFields.addButton")}
      </Button>
    </div>
  );
}
