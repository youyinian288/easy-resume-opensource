declare global {
  interface Window {
    showDirectoryPicker(
      options?: FilePickerOptions
    ): Promise<FileSystemDirectoryHandle>;
  }
}

interface FilePickerOptions {
  id?: string;
  multiple?: boolean;
  mode?: "read" | "readwrite";
}

export {};
