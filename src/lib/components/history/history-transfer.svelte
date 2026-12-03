<script lang="ts">
  import DatabasePlus from "@lucide/svelte/icons/database-plus";
  import FileBracesCorner from "@lucide/svelte/icons/file-braces-corner";
  import { Button } from "#lib/components/ui/button/index.js";
  import type {
    HistoryViewer,
    ImportResult,
  } from "#lib/history/history-viewer.svelte.js";
  import { downloadFile } from "#lib/history/transfer.js";
  import { cn } from "#lib/utils.js";

  interface Props {
    viewer: HistoryViewer;
    /** 기록을 편집하는 동안에는 내보내거나 가져오지 않는다. */
    disabled?: boolean;
  }

  let { viewer, disabled = false }: Props = $props();

  let fileInput = $state<HTMLInputElement | null>(null);
  /** 내보내거나 가져오는 중인지. 그동안은 버튼을 잠시 누를 수 없다. */
  let busy = $state(false);
  let message = $state("");
  let failed = $state(false);

  async function exportHistory() {
    if (disabled || busy) return;
    busy = true;
    const file = await viewer.exportHistory();
    busy = false;
    if (!file) {
      showMessage("내보낼 기록을 읽을 수 없습니다.", true);
      return;
    }
    downloadFile(file.name, file.blob);
    showMessage(`기록 ${file.count}개를 내보냈습니다.`, false);
  }

  function chooseFile() {
    if (disabled || busy) return;
    fileInput?.click();
  }

  async function importFile(
    event: Event & { currentTarget: HTMLInputElement },
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // 같은 파일을 다시 골라도 change가 일어나도록 비운다.
    input.value = "";
    if (!file || disabled || busy) return;

    busy = true;
    let result: ImportResult;
    try {
      result = await viewer.importHistory(await file.text());
    } catch {
      result = { ok: false, reason: "format" };
    }
    busy = false;
    showMessage(describeImport(result), !result.ok);
  }

  function describeImport(result: ImportResult): string {
    if (!result.ok) {
      switch (result.reason) {
        case "format":
        case "version":
          return "기록 파일을 읽을 수 없습니다.";
        case "unavailable":
          return "이 브라우저에는 기록을 저장할 수 없습니다.";
        case "storage":
          return "기록을 저장하지 못했습니다. 다시 시도해 주세요.";
      }
    }

    const { added, replaced, kept, invalid } = result;
    let sentence = "";
    const counts: string[] = [];
    if (added + replaced > 0) {
      sentence = `기록 ${added + replaced}개를 가져왔습니다.`;
      if (added > 0) counts.push(`새 기록 ${added}개`);
      if (replaced > 0) {
        counts.push(`수정 ${replaced}개`);
      }
    } else {
      sentence = "가져온 기록이 없습니다.";
    }
    if (kept > 0) {
      counts.push(`기존 기록 ${kept}개`);
    }
    if (invalid > 0) {
      counts.push(`읽을 수 없는 기록 ${invalid}개`);
    }
    return counts.length > 0 ? `${sentence} (${counts.join(", ")})` : sentence;
  }

  function showMessage(text: string, isError: boolean) {
    message = text;
    failed = isError;
  }
</script>

<div
  role="group"
  aria-labelledby="history-transfer-title"
  class="flex flex-col gap-3"
>
  <div
    class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
  >
    <div class="flex flex-col gap-1.5">
      <p id="history-transfer-title" class="text-sm leading-none font-medium">
        기록 파일
      </p>
      <p class="text-sm break-keep text-muted-foreground">
        이 브라우저에 저장된 기록을 JSON 파일로 내보내거나, 내보낸 파일에서
        기록을 가져옵니다.
      </p>
    </div>
    <!-- 가져오는 동안 잠시 누를 수 없는 버튼은 초점을 잃지 않도록 aria-disabled로 표시한다. -->
    <div class="flex shrink-0 gap-2">
      <Button
        variant="outline"
        {disabled}
        aria-disabled={busy || undefined}
        onclick={exportHistory}
      >
        <FileBracesCorner />
        내보내기
      </Button>
      <Button
        variant="outline"
        {disabled}
        aria-disabled={busy || undefined}
        onclick={chooseFile}
      >
        <DatabasePlus />
        가져오기
      </Button>
      <input
        type="file"
        accept=".json,application/json"
        class="hidden"
        tabindex="-1"
        aria-hidden="true"
        bind:this={fileInput}
        onchange={importFile}
      />
    </div>
  </div>
  <!-- 결과 문구가 바뀌면 읽어 주도록 영역을 미리 두고 내용만 바꾼다. -->
  <p
    role="status"
    class={cn(
      "text-sm break-keep",
      !message && "hidden",
      failed ? "text-destructive" : "text-muted-foreground",
    )}
  >
    {message}
  </p>
</div>
