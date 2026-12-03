import type { ReactNode } from "react";
import { useTranslations } from "@/i18n/LocaleProvider";
import FormField from "@/features/editor/FormField";

type TextKey<T> = Extract<{ [K in keyof T]-?: T[K] extends string | undefined ? K : never }[keyof T], string>;
export type InputRow<T> = {
  key: TextKey<T>;
  type?: "text" | "editor" | "date" | "date-range";
  half?: boolean;
  present?: boolean;
  label?: string;
  placeholder?: string;
} | "accessory";

export interface EntryFields<T> {
  namespace: string;
  rows: InputRow<T>[];
  accessory?: (item: T, patch: (changes: Partial<T>) => void) => ReactNode;
}

export default function EntryForm<T>({ item, spec, patch }: {
  item: T;
  spec: EntryFields<T>;
  patch: (changes: Partial<T>) => void;
}) {
  const t = useTranslations(spec.namespace);
  return (
    <div className="grid grid-cols-2 gap-4 border-t p-4">
      {spec.rows.map(row => {
        if (row === "accessory") return <div key={row} className="col-span-2">{spec.accessory?.(item, patch)}</div>;
        return (
          <div key={row.key} className={row.half ? "col-span-2 sm:col-span-1" : "col-span-2"}>
            <FormField label={row.label ?? t(`labels.${row.key}`)}
              type={row.type} value={String(item[row.key] ?? "")}
              placeholder={row.placeholder ?? t(`placeholders.${row.key}`)}
              showPresentSwitch={row.present}
              onChange={value => patch({ [row.key]: value } as Partial<T>)} />
          </div>
        );
      })}
    </div>
  );
}
