import React, { useEffect, useMemo, useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  PaintBucket,
  Redo,
  Underline as UnderlineIcon,
  Undo,
  Unlink,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/design-system/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/design-system/DropdownMenu";
import { Input } from "@/design-system/Input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/Popover";
import {
  getOrderedListNumbering,
  setOrderedListNumbering,
} from "@/features/rich-text/extensions/orderedListMode";
import FontSizeMenu from "@/features/rich-text/FontSizeMenu";
import { useTranslations } from "@/i18n/LocaleProvider";
import { normalizeLinkHref } from "@/shared/utils/richTextHtml";
import { cn } from "@/shared/utils/formatters";

interface SwatchOption {
  labelKey: string;
  hex: string;
}

const SWATCH_PALETTE: readonly SwatchOption[] = [
  { labelKey: "colors.black", hex: "#000000" },
  { labelKey: "colors.darkGray", hex: "#333333" },
  { labelKey: "colors.gray", hex: "#666666" },
  { labelKey: "colors.red", hex: "#FF0000" },
  { labelKey: "colors.orange", hex: "#FF4D00" },
  { labelKey: "colors.orangeYellow", hex: "#FF9900" },
  { labelKey: "colors.yellow", hex: "#FFCC00" },
  { labelKey: "colors.yellowGreen", hex: "#33CC00" },
  { labelKey: "colors.green", hex: "#00CC00" },
  { labelKey: "colors.cyan", hex: "#00CCCC" },
  { labelKey: "colors.lightBlue", hex: "#0066FF" },
  { labelKey: "colors.blue", hex: "#0000FF" },
  { labelKey: "colors.purple", hex: "#6600FF" },
  { labelKey: "colors.magenta", hex: "#CC00FF" },
  { labelKey: "colors.pink", hex: "#FF00FF" },
];

interface ToolbarIconButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  tooltip?: string;
  children: React.ReactNode;
}

function ToolbarIconButton({
  onClick,
  active = false,
  disabled = false,
  tooltip,
  children,
}: ToolbarIconButtonProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <Button
        onMouseDown={(e) => e.preventDefault()}
        variant={active ? "secondary" : "ghost"}
        size="sm"
        disabled={disabled}
        className={cn(
          "h-9 w-9 rounded-md p-0 transition-all duration-200 hover:scale-105",
          active
            ? "bg-primary/10 text-primary hover:bg-primary/20 dark:bg-secondary dark:text-foreground dark:hover:bg-accent"
            : "hover:bg-primary/5 dark:hover:bg-secondary",
          disabled && "opacity-50"
        )}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {children}
      </Button>
      {tooltip && hovered && (
        <div
          className={cn(
            "absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-xs transition-opacity duration-200",
            "bg-secondary text-secondary-foreground dark:bg-secondary dark:text-foreground"
          )}
        >
          {tooltip}
        </div>
      )}
    </div>
  );
}

interface SwatchPalettePopoverProps {
  editor: Editor;
  mode: "foreground" | "highlight";
}

function SwatchPalettePopover({ editor, mode }: SwatchPalettePopoverProps) {
  const t = useTranslations("richEditor");
  const [activeHex, setActiveHex] = useState<string | null>(null);

  useEffect(() => {
    const syncSwatch = () => {
      if (mode === "foreground") {
        const val = editor.getAttributes("textStyle").color;
        setActiveHex(typeof val === "string" ? val : null);
        return;
      }
      const attr = editor.getAttributes("highlight");
      const val =
        typeof attr === "string"
          ? attr
          : typeof attr?.color === "string"
            ? attr.color
            : null;
      setActiveHex(val);
    };

    syncSwatch();
    editor.on("selectionUpdate", syncSwatch);
    editor.on("transaction", syncSwatch);
    return () => {
      editor.off("selectionUpdate", syncSwatch);
      editor.off("transaction", syncSwatch);
    };
  }, [editor, mode]);

  const title = mode === "foreground" ? t("textColor") : t("backgroundColor");

  const handleClear = () => {
    if (mode === "foreground") {
      editor.chain().focus().unsetColor().run();
    } else {
      editor.chain().focus().unsetHighlight().run();
    }
    setActiveHex(null);
  };

  const handlePick = (hex: string) => {
    if (mode === "foreground") {
      editor.chain().focus().setColor(hex).run();
    } else {
      editor.chain().focus().setHighlight({ color: hex }).run();
    }
    setActiveHex(hex);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="group relative h-9 w-9 rounded-md p-0 transition-all duration-200 hover:scale-105 hover:bg-primary/5"
        >
          {mode === "foreground" ? (
            <PaintBucket
              className="h-5 w-5"
              style={{
                color: activeHex || "currentColor",
                filter: activeHex
                  ? "drop-shadow(0 1px 1px rgba(0,0,0,0.1))"
                  : "none",
              }}
            />
          ) : (
            <div className="relative">
              <Highlighter
                className="h-5 w-5"
                style={{
                  color: "currentColor",
                  filter: activeHex
                    ? "drop-shadow(0 1px 1px rgba(0,0,0,0.1))"
                    : "none",
                }}
              />
              {activeHex && (
                <div
                  className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full border border-white"
                  style={{ backgroundColor: activeHex }}
                />
              )}
            </div>
          )}
          <span className="sr-only">{title}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 rounded-lg p-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            {mode === "foreground" ? (
              <PaintBucket className="h-4 w-4" />
            ) : (
              <Highlighter className="h-4 w-4" />
            )}
            <span className="text-sm font-medium">{title}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border hover:bg-muted"
              onClick={handleClear}
            >
              <span className="text-xl leading-none text-muted-foreground">/</span>
            </button>
            {SWATCH_PALETTE.map((swatch) => (
              <button
                type="button"
                key={swatch.hex}
                title={t(swatch.labelKey)}
                onClick={() => handlePick(swatch.hex)}
                className={cn(
                  "relative h-8 w-8 rounded-md border transition-transform hover:scale-110",
                  activeHex === swatch.hex && "ring-2 ring-primary ring-offset-2"
                )}
                style={{
                  backgroundColor: swatch.hex,
                  borderColor:
                    mode === "foreground"
                      ? swatch.hex === "#FFFFFF"
                        ? "#E2E8F0"
                        : swatch.hex
                      : "transparent",
                }}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function LinkControlPopover({ editor }: { editor: Editor }) {
  const t = useTranslations("richEditor");
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const linkActive = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance.isActive("link"),
  });

  useEffect(() => {
    if (open) {
      setUrlInput(editor.getAttributes("link").href || "");
    }
  }, [editor, open]);

  const applyLink = () => {
    const normalized = normalizeLinkHref(urlInput);
    if (!normalized) {
      toast.error(t("linkInvalid"));
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href: normalized,
        target: "_blank",
        rel: "noopener noreferrer",
      })
      .run();

    setUrlInput(normalized);
    setOpen(false);
  };

  const clearLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setUrlInput("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={linkActive ? "secondary" : "ghost"}
          size="sm"
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "h-9 w-9 rounded-md p-0 transition-all duration-200 hover:scale-105",
            linkActive
              ? "bg-primary/10 text-primary hover:bg-primary/20 dark:bg-secondary dark:text-foreground dark:hover:bg-accent"
              : "hover:bg-primary/5 dark:hover:bg-secondary"
          )}
        >
          <Link2 className="h-5 w-5" />
          <span className="sr-only">{t("link")}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-lg p-3" align="start">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4" />
            <span className="text-sm font-medium">{t("link")}</span>
          </div>
          <Input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t("linkPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
          />
          <div className="flex items-center justify-end gap-2">
            {linkActive && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearLink}
              >
                <Unlink className="mr-1.5 h-4 w-4" />
                {t("linkRemove")}
              </Button>
            )}
            <Button type="button" size="sm" onClick={applyLink}>
              {t("linkApply")}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface RichTextToolbarProps {
  editor: Editor;
  onPolish?: () => void;
}

export const RichTextToolbar = React.memo(
  ({ editor, onPolish }: RichTextToolbarProps) => {
    const t = useTranslations("richEditor");
    const status = useEditorState({
      editor,
      selector: ({ editor: current }) => ({
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        alignLeft: current.isActive({ textAlign: "left" }),
        alignCenter: current.isActive({ textAlign: "center" }),
        alignRight: current.isActive({ textAlign: "right" }),
        alignJustify: current.isActive({ textAlign: "justify" }),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        numbering: getOrderedListNumbering(current),
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      }),
    });

    const alignActions = useMemo(
      () => [
        {
          id: "left",
          active: status.alignLeft,
          tooltip: t("alignLeft"),
          icon: <AlignLeft className="h-5 w-5" />,
          run: () => editor.chain().focus().setTextAlign("left").run(),
        },
        {
          id: "center",
          active: status.alignCenter,
          tooltip: t("alignCenter"),
          icon: <AlignCenter className="h-5 w-5" />,
          run: () => editor.chain().focus().setTextAlign("center").run(),
        },
        {
          id: "right",
          active: status.alignRight,
          tooltip: t("alignRight"),
          icon: <AlignRight className="h-5 w-5" />,
          run: () => editor.chain().focus().setTextAlign("right").run(),
        },
        {
          id: "justify",
          active: status.alignJustify,
          tooltip: t("alignJustify"),
          icon: <AlignJustify className="h-5 w-5" />,
          run: () => editor.chain().focus().setTextAlign("justify").run(),
        },
      ],
      [editor, status.alignCenter, status.alignJustify, status.alignLeft, status.alignRight, t]
    );

    return (
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 border-b px-2 py-1.5",
          "bg-background dark:border-border dark:bg-secondary/50"
        )}
      >
        <div className="flex flex-wrap items-center gap-0.5">
          <ToolbarIconButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            active={status.bold}
            tooltip={t("bold")}
          >
            <Bold className="h-5 w-5" />
          </ToolbarIconButton>
          <ToolbarIconButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            active={status.italic}
            tooltip={t("italic")}
          >
            <Italic className="h-5 w-5" />
          </ToolbarIconButton>
          <ToolbarIconButton
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            active={status.underline}
            tooltip={t("underline")}
          >
            <UnderlineIcon className="h-5 w-5" />
          </ToolbarIconButton>
          <LinkControlPopover editor={editor} />
          <SwatchPalettePopover editor={editor} mode="foreground" />
          <SwatchPalettePopover editor={editor} mode="highlight" />
          <FontSizeMenu editor={editor} />
        </div>

        <div className="h-5 w-px bg-border/60 dark:bg-border" />

        <div className="flex items-center gap-0.5">
          {alignActions.map((item) => (
            <ToolbarIconButton
              key={item.id}
              onClick={item.run}
              active={item.active}
              tooltip={item.tooltip}
            >
              {item.icon}
            </ToolbarIconButton>
          ))}
        </div>

        <div className="h-5 w-px bg-border/60 dark:bg-border" />

        <div className="flex items-center gap-0.5">
          <ToolbarIconButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            active={status.bulletList}
            tooltip={t("bulletList")}
          >
            <List className="h-5 w-5" />
          </ToolbarIconButton>
          <ToolbarIconButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            active={status.orderedList}
            tooltip={t("orderedList")}
          >
            <ListOrdered className="h-5 w-5" />
          </ToolbarIconButton>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 w-6 p-0"
                aria-label={t("listNumbering")}
                disabled={!status.numbering}
                onMouseDown={(e) => e.preventDefault()}
              >
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <DropdownMenuItem
                disabled={status.numbering?.nextStart == null}
                onSelect={() => setOrderedListNumbering(editor, "continue")}
              >
                {t("continueNumbering")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setOrderedListNumbering(editor, "restart")}
              >
                {t("restartNumbering")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="h-5 w-px bg-border/60 dark:bg-border" />

        <div className="flex items-center space-x-1">
          <ToolbarIconButton
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!status.canUndo}
            tooltip={t("undo")}
          >
            <Undo className="h-4 w-4" />
          </ToolbarIconButton>
          <ToolbarIconButton
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!status.canRedo}
            tooltip={t("redo")}
          >
            <Redo className="h-4 w-4" />
          </ToolbarIconButton>
          {onPolish && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPolish();
              }}
              className="group ml-1 h-8 gap-1.5 border-primary/20 px-3 text-xs text-primary transition-all duration-300 hover:border-primary/40 hover:bg-primary/5"
            >
              <Wand2 className="h-3 w-3 transition-transform group-hover:rotate-12" />
              {t("aiPolish")}
            </Button>
          )}
        </div>
      </div>
    );
  }
);
RichTextToolbar.displayName = "RichTextToolbar";
