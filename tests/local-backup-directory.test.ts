import test from "node:test";
import assert from "node:assert/strict";
import { queryPermissionState, verifyPermission } from "../src/utils/fileSystem";
import {
  normalizeLocalBackupSaveMode,
  sanitizePdfFileName,
  writePdfBlobToDirectoryHandle,
} from "../src/utils/resumeFileSync";

function createMockDirectoryHandle(options: {
  name?: string;
  queryState?: PermissionState;
  requestState?: PermissionState;
  throwOnRequest?: boolean;
}) {
  const writtenFiles = new Map<string, Blob>();
  let requestCalls = 0;

  const makeFileHandle = (filePath: string) => ({
    kind: "file" as const,
    name: filePath.split("/").pop() || filePath,
    async createWritable() {
      let buffered: Blob | null = null;
      return {
        async write(data: Blob) {
          buffered = data;
        },
        async close() {
          if (buffered) {
            writtenFiles.set(filePath, buffered);
          }
        },
      };
    },
  });

  const makeDir = (prefix: string): any => ({
    kind: "directory" as const,
    name: prefix || options.name || "MyResumes",
    async queryPermission() {
      return options.queryState ?? "granted";
    },
    async requestPermission() {
      requestCalls += 1;
      if (options.throwOnRequest) {
        throw new Error("User activation is required");
      }
      return options.requestState ?? "granted";
    },
    async getDirectoryHandle(subName: string) {
      return makeDir(prefix ? `${prefix}/${subName}` : subName);
    },
    async getFileHandle(fileName: string) {
      const full = prefix ? `${prefix}/${fileName}` : fileName;
      return makeFileHandle(full);
    },
  });

  return {
    handle: makeDir("") as FileSystemDirectoryHandle,
    writtenFiles,
    getRequestCalls: () => requestCalls,
  };
}

test("sanitizePdfFileName normalizes invalid chars and guarantees single .pdf suffix", () => {
  assert.equal(sanitizePdfFileName("张三/后端:简历.pdf"), "张三_后端_简历.pdf");
  assert.equal(sanitizePdfFileName("My Resume"), "My Resume.pdf");
  assert.equal(sanitizePdfFileName("REPORT.PDF"), "REPORT.pdf");
  assert.equal(sanitizePdfFileName("   "), "resume.pdf");
});

test("normalizeLocalBackupSaveMode defaults to json-and-pdf and preserves json", () => {
  assert.equal(normalizeLocalBackupSaveMode("json"), "json");
  assert.equal(normalizeLocalBackupSaveMode("json-and-pdf"), "json-and-pdf");
  assert.equal(normalizeLocalBackupSaveMode(undefined), "json-and-pdf");
  assert.equal(normalizeLocalBackupSaveMode("unknown"), "json-and-pdf");
});

test("verifyPermission skips requestPermission in non-interactive mode and catches errors in interactive mode", async () => {
  const promptMock = createMockDirectoryHandle({
    queryState: "prompt",
    requestState: "granted",
  });

  assert.equal(await queryPermissionState(promptMock.handle, "readwrite"), "prompt");
  assert.equal(
    await verifyPermission(promptMock.handle, "readwrite", { interactive: false }),
    false
  );
  assert.equal(promptMock.getRequestCalls(), 0);

  assert.equal(
    await verifyPermission(promptMock.handle, "readwrite", { interactive: true }),
    true
  );
  assert.equal(promptMock.getRequestCalls(), 1);

  const throwingMock = createMockDirectoryHandle({
    queryState: "prompt",
    throwOnRequest: true,
  });
  assert.equal(
    await verifyPermission(throwingMock.handle, "readwrite", { interactive: true }),
    false
  );
});

test("writePdfBlobToDirectoryHandle writes PDF into pdf/ subfolder when granted", async () => {
  const mock = createMockDirectoryHandle({
    name: "ResumesBackup",
    queryState: "granted",
  });
  const blob = new Blob(["%PDF-1.7 mock"], { type: "application/pdf" });

  const result = await writePdfBlobToDirectoryHandle(
    mock.handle,
    blob,
    "Frontend:Resume.pdf"
  );

  assert.equal(result.saved, true);
  assert.equal(result.folderPath, "ResumesBackup");
  assert.equal(result.fileName, "Frontend_Resume.pdf");
  assert.equal(result.relativePath, "pdf/Frontend_Resume.pdf");
  assert.ok(mock.writtenFiles.has("pdf/Frontend_Resume.pdf"));
});

test("writePdfBlobToDirectoryHandle reports permission-required without prompting passively", async () => {
  const mock = createMockDirectoryHandle({
    name: "ResumesBackup",
    queryState: "prompt",
  });
  const blob = new Blob(["%PDF-1.7 mock"], { type: "application/pdf" });

  const result = await writePdfBlobToDirectoryHandle(
    mock.handle,
    blob,
    "Resume.pdf",
    { interactive: false }
  );

  assert.equal(result.saved, false);
  assert.equal(result.reason, "permission-required");
  assert.equal(result.folderPath, "ResumesBackup");
  assert.equal(mock.getRequestCalls(), 0);
  assert.equal(mock.writtenFiles.size, 0);
});
