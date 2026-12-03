// 기록을 JSON 파일로 내보내고 가져온다.
//
// 파일은 `{ format, version, exportedAt, entries }` 모양이다. `entries`는 저장소의 이력(`HistoryEntry`)
// 그대로이므로, 이력의 모양을 바꾸지 않는 규칙(`history.ts`)이 파일에도 그대로 적용된다.
// 예전 앱이 새 파일을 읽지 못하게 되는 변경을 할 때만 `EXPORT_VERSION`을 올린다.

import type { HistoryEntry } from "#lib/timer/history.js";
import { parseHistoryEntry } from "#lib/timer/storage.js";

/** 이 앱이 내보낸 기록 파일임을 나타내는 값 */
export const EXPORT_FORMAT = "focus-timer-history";
/** 기록 파일의 형식 버전. 이보다 높은 버전의 파일은 읽지 않는다. */
export const EXPORT_VERSION = 1;

export interface HistoryExport {
  format: typeof EXPORT_FORMAT;
  version: number;
  /** 내보낸 시각 (ISO 8601, UTC) */
  exportedAt: string;
  /** 시작 시각 순 */
  entries: HistoryEntry[];
}

export interface ExportFile {
  name: string;
  blob: Blob;
  /** 내보낸 세션 수 */
  count: number;
}

/**
 * 이력 목록으로 내려받을 기록 파일을 만든다.
 * 파일 이름에는 이 브라우저의 현지 날짜와 시각을 쓴다 (예: `focus-timer-history-20261203T213405.json`).
 */
export function createExportFile(
  entries: readonly HistoryEntry[],
  now: number,
): ExportFile {
  const data: HistoryExport = {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date(now).toISOString(),
    entries: [...entries],
  };
  const date = new Date(now);
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp =
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return {
    name: `focus-timer-history-${stamp}.json`,
    blob: new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    }),
    count: entries.length,
  };
}

/** 파일을 내려받게 한다. */
export function downloadFile(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // 내려받기가 시작되기 전에 주소를 없애지 않도록 조금 뒤에 정리한다.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ParsedImport =
  | {
      ok: true;
      /** 읽은 이력. id가 겹치면 수정 시각이 더 나중인 것 하나만 남긴다. */
      entries: HistoryEntry[];
      /** 깨져서 건너뛴 이력 수 */
      invalid: number;
    }
  | {
      ok: false;
      /** format: 이 앱의 기록 파일이 아님, version: 더 새로운 앱이 내보낸 파일 */
      reason: "format" | "version";
    };

/** 기록 파일의 내용을 읽는다. 이력 하나하나는 저장소에서 읽을 때와 같은 규칙으로 검사한다. */
export function parseImportFile(text: string): ParsedImport {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "format" };
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("format" in data) ||
    data.format !== EXPORT_FORMAT ||
    !("version" in data) ||
    !Number.isSafeInteger(data.version) ||
    (data.version as number) < 1 ||
    !("entries" in data) ||
    !Array.isArray(data.entries)
  ) {
    return { ok: false, reason: "format" };
  }
  if ((data.version as number) > EXPORT_VERSION) {
    return { ok: false, reason: "version" };
  }

  const byId = new Map<string, HistoryEntry>();
  let invalid = 0;
  for (const value of data.entries as unknown[]) {
    const entry = parseHistoryEntry(value);
    if (!entry) {
      invalid += 1;
      continue;
    }
    // 저장소와 같은 규칙으로 하나만 남긴다. 수정 시각이 같으면 먼저 나온 것을 남긴다.
    const previous = byId.get(entry.id);
    if (!previous || entry.updatedAt > previous.updatedAt) {
      byId.set(entry.id, entry);
    }
  }
  return { ok: true, entries: [...byId.values()], invalid };
}
