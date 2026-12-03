import { useEffect } from "react";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import { syncResumesFromDirectory } from "@/services/localDirectoryStore";

let directorySyncFinished = false;
let directorySyncTask: Promise<void> | null = null;

export function useDirectoryAutoSync(): void {
  const updateResumeFromFile = useResumeStore(
    (state) => state.updateResumeFromFile
  );

  useEffect(() => {
    if (directorySyncFinished || directorySyncTask) {
      return;
    }

    directorySyncTask = syncResumesFromDirectory(updateResumeFromFile)
      .then(() => undefined)
      .catch((err) => {
        console.error("Error syncing resume directory:", err);
      })
      .finally(() => {
        directorySyncFinished = true;
        directorySyncTask = null;
      });
  }, [updateResumeFromFile]);
}

export const useResumeDirectorySync = useDirectoryAutoSync;
