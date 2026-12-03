import { useCallback, useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Certificate } from "@/domain/resume/schema";
import { useResumeStore } from "@/store/useResumeStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import { generateUUID } from "@/services/idGenerator";
import { compressImage, estimateBase64Size } from "@/services/imageCodec";
import { Button } from "@/design-system/Button";
import { Slider } from "@/design-system/Slider";
import ThemeModal from "@/features/common/ConfirmActionModal";

const TWO_MB = 2 * 1024 * 1024;

async function encodeCertificateImage(file: File): Promise<string> {
  if (file.size <= TWO_MB) {
    return compressImage(file, 1200, 1200, 0.8);
  }
  const attempts: [number, number][] = [
    [800, 0.7],
    [600, 0.5],
    [400, 0.4],
  ];
  let encoded = "";
  for (const [edge, quality] of attempts) {
    encoded = await compressImage(file, edge, edge, quality);
    if (estimateBase64Size(encoded) <= TWO_MB) break;
  }
  return encoded;
}

function CertificateCard({ certificate }: { certificate: Certificate }) {
  const t = useTranslations("workbench.certificatesPanel");
  const updateCertificate = useResumeStore((s) => s.updateCertificate);
  const removeCertificate = useResumeStore((s) => s.removeCertificate);
  const setDraggingProjectId = useResumeStore((s) => s.setDraggingProjectId);
  const dragControls = useDragControls();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <Reorder.Item
      id={certificate.id}
      value={certificate}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={() => setDraggingProjectId(null)}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card hover:border-primary/50"
    >
      <div className="flex h-24">
        <div
          onPointerDown={(e) => {
            dragControls.start(e);
            setDraggingProjectId(certificate.id);
          }}
          onPointerUp={() => setDraggingProjectId(null)}
          onPointerCancel={() => setDraggingProjectId(null)}
          className="flex w-8 shrink-0 cursor-grab touch-none items-center justify-center border-r border-border hover:bg-muted/50"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground transition-transform group-hover:scale-110" />
        </div>

        <div className="flex w-24 shrink-0 items-center justify-center overflow-hidden border-r border-border bg-muted/20 p-2">
          <img
            src={certificate.url}
            alt="cert"
            className="max-h-full max-w-full object-contain drop-shadow-sm"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {t("width")}: {certificate.width}%
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="-mr-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/50"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Slider
            value={[certificate.width]}
            min={10}
            max={100}
            step={5}
            onValueChange={([width]) =>
              updateCertificate(certificate.id, { width })
            }
          />
        </div>
      </div>

      <ThemeModal
        isOpen={confirmDelete}
        title={t("delete")}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          removeCertificate(certificate.id);
          setConfirmDelete(false);
        }}
      />
    </Reorder.Item>
  );
}

export default function CertificatesEditor() {
  const t = useTranslations("workbench.certificatesPanel");
  const certificates = useResumeStore((s) => s.activeResume?.certificates ?? []);
  const activeSection = useResumeStore((s) => s.activeResume?.activeSection);
  const updateCertificatesBatch = useResumeStore(
    (s) => s.updateCertificatesBatch,
  );
  const addCertificate = useResumeStore((s) => s.addCertificate);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("Format error");
        return;
      }
      try {
        const url = await encodeCertificateImage(file);
        addCertificate({ id: generateUUID(), url, width: 100 });
      } catch {
        toast.error("Upload error");
      }
    },
    [addCertificate],
  );

  useEffect(() => {
    if (activeSection !== "certificates") return;
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.includes("image")) {
          const blob = item.getAsFile();
          if (blob) {
            void handleUpload(blob);
            event.preventDefault();
            break;
          }
        }
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [activeSection, handleUpload]);

  return (
    <div className="space-y-4 rounded-lg border-border bg-card px-4 py-4">
      <p className="text-sm text-gray-500">{t("tips")}</p>

      {certificates.length === 0 && (
        <div className="rounded-lg border border-dashed py-8 text-center text-sm text-gray-400">
          {t("empty")}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (files) Array.from(files).forEach((f) => void handleUpload(f));
          if (inputRef.current) inputRef.current.value = "";
        }}
      />

      <Reorder.Group
        axis="y"
        values={certificates}
        onReorder={updateCertificatesBatch}
        className="space-y-3"
      >
        {certificates.map((cert) => (
          <CertificateCard key={cert.id} certificate={cert} />
        ))}

        <Button onClick={() => inputRef.current?.click()} className="w-full">
          <ImagePlus className="mr-2 h-4 w-4" />
          {t("addButton")}
        </Button>
      </Reorder.Group>
    </div>
  );
}
