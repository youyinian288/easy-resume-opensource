import { useResumeDirectorySync } from "@/features/shell/useDirectoryAutoSync";
import { Toaster } from "@/design-system/Toaster";
import resumeFontsCss from "@/styles/resume-fonts.css?url";
import tiptapCss from "@/styles/tiptap.scss?url";
import sonnerCss from "sonner/dist/styles.css?url";
import editorVendorCss from "@/styles/editor-vendor.css?url";

export default function EditorRuntimeAssets() {
  useResumeDirectorySync();

  return (
    <>
      <link rel="stylesheet" href={resumeFontsCss} />
      <link rel="stylesheet" href={tiptapCss} />
      <link rel="stylesheet" href={sonnerCss} />
      <link rel="stylesheet" href={editorVendorCss} />
      <Toaster position="top-center" richColors />
    </>
  );
}
