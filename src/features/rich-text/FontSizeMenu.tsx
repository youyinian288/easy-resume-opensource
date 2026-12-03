import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/design-system/Select";
import { useTranslations } from "@/i18n/LocaleProvider";

const AVAILABLE_FONT_SIZES = [12, 13, 14, 15, 16, 18, 20, 24] as const;

interface SelectionFontState {
  enabled: boolean;
  value: string;
}

function inspectSelectionFontSize(editor: Editor): SelectionFontState {
  const { doc, selection } = editor.state;
  const detected = new Set<string>();

  if (!selection.empty) {
    doc.nodesBetween(selection.from, selection.to, (node) => {
      if (!node.isText) return;
      const mark = node.marks.find((item) => item.type.name === "textStyle");
      detected.add(mark?.attrs.fontSize || "default");
    });
  }

  const value =
    detected.size > 1
      ? "mixed"
      : (detected.values().next().value ?? "default");

  return {
    enabled: detected.size > 0,
    value,
  };
}

export default function FontSizeMenu({ editor }: { editor: Editor }) {
  const t = useTranslations("richEditor");
  const [selectionState, setSelectionState] = useState<SelectionFontState>(() =>
    inspectSelectionFontSize(editor)
  );
  const snapshotRef = useRef(editor.state);

  useEffect(() => {
    const updateSelection = () => {
      const next = inspectSelectionFontSize(editor);
      setSelectionState((prev) =>
        prev.enabled === next.enabled && prev.value === next.value ? prev : next
      );
    };

    updateSelection();
    editor.on("transaction", updateSelection);
    return () => {
      editor.off("transaction", updateSelection);
    };
  }, [editor]);

  const handleSizeSelect = (value: string) => {
    const saved = snapshotRef.current;
    if (!editor.state.doc.eq(saved.doc) || saved.selection.empty) {
      return;
    }

    const chain = editor.chain().focus().setTextSelection({
      from: saved.selection.from,
      to: saved.selection.to,
    });

    if (value === "default") {
      chain.unsetFontSize().run();
      return;
    }

    if (AVAILABLE_FONT_SIZES.some((px) => `${px}px` === value)) {
      chain.setFontSize(value).run();
    }
  };

  const displayLabel =
    selectionState.value === "mixed"
      ? t("fontSizeMixed")
      : selectionState.value === "default"
        ? t("fontSizeDefault")
        : selectionState.value;

  return (
    <span
      title={selectionState.enabled ? t("fontSize") : t("fontSizeSelectText")}
    >
      <Select
        value={selectionState.value}
        disabled={!selectionState.enabled}
        onOpenChange={(open) => {
          if (open) {
            snapshotRef.current = editor.state;
          }
        }}
        onValueChange={handleSizeSelect}
      >
        <SelectTrigger className="h-8 w-24 text-xs" aria-label={t("fontSize")}>
          <span>{displayLabel}</span>
        </SelectTrigger>
        <SelectContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editor.commands.focus();
          }}
        >
          <SelectItem value="default">{t("fontSizeReset")}</SelectItem>
          {AVAILABLE_FONT_SIZES.map((px) => (
            <SelectItem key={px} value={`${px}px`}>
              {px}px
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </span>
  );
}
