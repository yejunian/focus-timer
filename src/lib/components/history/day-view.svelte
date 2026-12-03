<script lang="ts">
  import ChevronLeftIcon from "@lucide/svelte/icons/chevron-left";
  import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
  import PencilIcon from "@lucide/svelte/icons/pencil";
  import RotateCcwIcon from "@lucide/svelte/icons/rotate-ccw";
  import XIcon from "@lucide/svelte/icons/x";
  import { tick } from "svelte";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import { Textarea } from "#lib/components/ui/textarea/index.js";
  import { formatDayTitle } from "#lib/history/day.js";
  import type { HistoryViewer } from "#lib/history/history-viewer.svelte.js";
  import type { DayRow } from "#lib/history/stats.js";
  import {
    formatClock,
    formatPauseSummary,
    formatSpokenDuration,
    formatSpokenPauseSummary,
  } from "#lib/timer/format.js";
  import { OUTCOME_MAX_LENGTH } from "#lib/timer/history.js";
  import { GOAL_MAX_LENGTH } from "#lib/timer/model.js";
  import { cn } from "#lib/utils.js";
  import ConcentrationInput from "./concentration-input.svelte";
  import ConcentrationStars from "./concentration-stars.svelte";
  import { headerRowClass, rowBorderClass } from "./table-styles.js";

  interface Props {
    viewer: HistoryViewer;
    /** 날짜 제목. 4주 보기에서 날짜를 골라 넘어올 때 초점을 준다. */
    heading?: HTMLElement | null;
  }

  let { viewer, heading = $bindable(null) }: Props = $props();

  const title = $derived(formatDayTitle(viewer.day, viewer.today));
  const rows = $derived(viewer.dayRows);

  // 열 너비는 고정해 두어 행마다 내용이 달라도 열이 흔들리지 않게 한다.
  // 목표와 결과는 넓은 화면에서만 "세션"과 "집중도" 열 너비를 더한 만큼(22 + 20) 들여써
  // "진행 시간 / 목표 시간" 열에 맞춘다.
  const sessionColumnClass = "w-22 shrink-0";
  const detailsIndentClass = "sm:pl-42";
  const concentrationColumnClass = "w-20 shrink-0";
  /** 편집할 때 행 끝에 두는 삭제·복원 버튼 열 */
  const actionColumnClass = "w-8 shrink-0";
  /** 편집할 때 목표·결과 입력란 앞의 이름표 */
  const editLabelClass = "w-10 shrink-0 text-xs text-muted-foreground";

  let editButton = $state<HTMLElement | null>(null);
  let saveButton = $state<HTMLElement | null>(null);
  let saveFailed = $state(false);

  // 삭제 확인 창은 닫히는 동안에도 문구가 남도록, 닫은 뒤에도 대상을 비우지 않는다.
  let deleteDialogOpen = $state(false);
  let deleteTarget = $state<DayRow | null>(null);

  // 편집을 시작하면 편집 버튼이 사라지므로, 편집 화면의 주요 버튼인 "저장"으로 초점을 옮긴다.
  async function startEditing() {
    saveFailed = false;
    viewer.startEditing();
    await tick();
    saveButton?.focus();
  }

  // 편집을 마치면 "취소"와 "저장"이 사라지므로 편집 버튼으로 초점을 돌려준다.
  // 기록을 모두 지워 편집 버튼이 없으면 날짜 제목으로 옮긴다.
  async function finishEditing(save: boolean) {
    if (viewer.saving) return;
    if (save) {
      saveFailed = false;
      if (!(await viewer.saveEditing())) {
        saveFailed = true;
        return;
      }
    } else {
      viewer.cancelEditing();
    }
    saveFailed = false;
    await tick();
    (editButton ?? heading)?.focus();
  }

  function askDelete(row: DayRow) {
    if (viewer.saving) return;
    deleteTarget = row;
    deleteDialogOpen = true;
  }

  function getKindLabel(row: DayRow): string {
    return row.kind === "focus" ? "집중" : "휴식";
  }
</script>

<section class="flex flex-col gap-3" aria-labelledby="day-view-title">
  <div class="flex items-center justify-between gap-2">
    <div class="flex min-w-0 items-center gap-1">
      <!-- 이전/다음 버튼으로 날짜를 옮기면 초점은 버튼에 남으므로 바뀐 날짜를 읽어 준다. -->
      <h2
        id="day-view-title"
        class="text-lg font-semibold tabular-nums outline-none"
        tabindex="-1"
        aria-live="polite"
        bind:this={heading}
      >
        {title}
      </h2>
      {#if !viewer.editing && rows.length > 0}
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-muted-foreground"
          aria-label="이날 기록 편집"
          bind:ref={editButton}
          onclick={startEditing}
        >
          <PencilIcon />
        </Button>
      {/if}
    </div>
    <!-- 편집하는 동안에는 날짜를 옮길 수 없으므로 이동 버튼 대신 취소, 저장 버튼을 둔다.
         저장하는 동안 잠시 누를 수 없는 버튼은 초점을 잃지 않도록 aria-disabled로 표시한다. -->
    {#if viewer.editing}
      <div class="flex items-center gap-1">
        <Button
          variant="outline"
          aria-disabled={viewer.saving || undefined}
          onclick={() => finishEditing(false)}
        >
          취소
        </Button>
        <Button
          aria-disabled={viewer.saving || undefined}
          bind:ref={saveButton}
          onclick={() => finishEditing(true)}
        >
          저장
        </Button>
      </div>
    {:else}
      <div class="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          aria-label="이전 날"
          onclick={() => viewer.showPreviousDay()}
        >
          <ChevronLeftIcon />
        </Button>
        <!-- 이미 오늘이어도 누르면 기록을 다시 읽는다. -->
        <Button variant="outline" onclick={() => viewer.showToday()}
          >오늘</Button
        >
        <Button
          variant="outline"
          size="icon"
          aria-label="다음 날"
          aria-disabled={!viewer.canShowNextDay || undefined}
          onclick={() => viewer.showNextDay()}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    {/if}
  </div>

  {#if saveFailed}
    <p role="alert" class="text-sm break-keep text-destructive">
      기록을 저장하지 못했습니다.
    </p>
  {/if}

  {#if rows.length === 0}
    <p class="py-10 text-center text-muted-foreground">
      이날은 기록이 없습니다.
    </p>
  {:else}
    <div role="table" aria-labelledby="day-view-title" class="text-sm">
      <div role="row" class={cn("flex border-b pb-2", headerRowClass)}>
        <div role="columnheader" class={sessionColumnClass}>세션</div>
        <div role="columnheader" class={concentrationColumnClass}>집중도</div>
        <div role="columnheader" class="min-w-0 flex-1">
          진행 시간 / 목표 시간
        </div>
        {#if viewer.editing}
          <div role="columnheader" class={actionColumnClass}>
            <span class="sr-only">삭제</span>
          </div>
        {/if}
      </div>
      {#each rows as row (row.id)}
        {@const draft = viewer.getDraft(row.id)}
        {@const deleted = viewer.isDeleted(row.id)}
        <!-- 삭제하기로 한 세션은 복원 버튼만 남기고 흐리게 보인다. -->
        {@const fadedClass = deleted && "opacity-50"}
        <!-- 목표와 한 일은 같은 행의 마지막 칸으로 두고, 줄을 바꿔 아래에 놓는다. -->
        <div
          role="row"
          class={cn("flex flex-wrap items-baseline py-2.5", rowBorderClass)}
        >
          <div
            role="rowheader"
            class={cn(
              sessionColumnClass,
              "flex items-baseline gap-1.5",
              fadedClass,
            )}
          >
            <span class="text-xs text-muted-foreground tabular-nums">
              <span aria-hidden="true">{row.startTime}~</span>
              <span class="sr-only">{row.startTime} 시작</span>
            </span>
            <span
              class={cn(
                "font-medium",
                row.kind === "focus"
                  ? "text-session-focus"
                  : "text-session-break",
              )}
            >
              {getKindLabel(row)}
            </span>
            {#if deleted}
              <span class="sr-only">(삭제 예정)</span>
            {/if}
          </div>
          <div role="cell" class={cn(concentrationColumnClass, fadedClass)}>
            {#if row.kind === "focus"}
              <!-- 편집하는 동안에는 고른 집중도를 바로 보여 준다. -->
              <ConcentrationStars
                value={draft?.concentration ?? row.concentration}
              />
            {/if}
          </div>
          <div
            role="cell"
            class={cn(
              "flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 tabular-nums",
              fadedClass,
            )}
          >
            <span class="whitespace-nowrap" aria-hidden="true">
              <span class="text-base font-semibold"
                >{formatClock(row.elapsedMs)}</span
              >
              / {row.plannedMinutes}분
            </span>
            <span class="sr-only">
              {formatSpokenDuration(row.elapsedMs)} 진행, 목표 {row.plannedMinutes}분{row.kind ===
                "focus" && row.pause
                ? ","
                : ""}
            </span>
            {#if row.kind === "focus" && row.pause}
              <!-- 좁은 화면에서는 진행 시간 아래 줄로 넘어간다. -->
              <span class="text-xs whitespace-nowrap text-muted-foreground">
                <span aria-hidden="true">
                  {formatPauseSummary(row.pause.ms, row.pause.count)}
                </span>
                <span class="sr-only">
                  {formatSpokenPauseSummary(row.pause.ms, row.pause.count)}
                </span>
              </span>
            {/if}
          </div>
          {#if viewer.editing}
            <!-- 삭제와 복원은 같은 버튼으로 한다. 삭제 확인 창이 닫히면 이 버튼으로 초점이 돌아온다. -->
            <div
              role="cell"
              class={cn(actionColumnClass, "flex justify-end self-center")}
            >
              <Button
                variant="ghost"
                size="icon-sm"
                class="-my-1 text-muted-foreground"
                aria-label="{row.startTime} {getKindLabel(row)} 세션 {deleted
                  ? '복원'
                  : '삭제'}"
                aria-disabled={viewer.saving || undefined}
                onclick={() =>
                  deleted ? viewer.setDeleted(row.id, false) : askDelete(row)}
              >
                {#if deleted}
                  <RotateCcwIcon />
                {:else}
                  <XIcon />
                {/if}
              </Button>
            </div>
          {/if}
          {#if row.kind === "focus" && draft}
            <!-- 편집할 때는 비어 있는 항목도 채울 수 있도록 모든 입력란을 보인다. -->
            <div
              role="cell"
              class={cn("mt-2 basis-full", detailsIndentClass, fadedClass)}
            >
              <div class="flex flex-col gap-2">
                <div class="flex items-center gap-2">
                  <span
                    id="concentration-label-{row.id}"
                    class={editLabelClass}
                  >
                    집중도
                  </span>
                  <ConcentrationInput
                    name="concentration-{row.id}"
                    labelledby="concentration-label-{row.id}"
                    value={draft.concentration}
                    disabled={deleted}
                    onValueChange={(concentration) =>
                      viewer.updateDraft(row.id, { concentration })}
                  />
                </div>
                <!-- 입력값은 받은 그대로 둔다. 바로 다듬으면 한글 IME 조합이 깨지므로 저장할 때 다듬는다. -->
                <div class="flex items-center gap-2">
                  <label for="goal-{row.id}" class={editLabelClass}>목표</label>
                  <Input
                    id="goal-{row.id}"
                    class="flex-1"
                    maxlength={GOAL_MAX_LENGTH}
                    disabled={deleted}
                    bind:value={
                      () => draft.goal,
                      (goal) => viewer.updateDraft(row.id, { goal })
                    }
                  />
                </div>
                <div class="flex items-start gap-2">
                  <label
                    for="outcome-{row.id}"
                    class={cn(editLabelClass, "pt-2")}
                  >
                    결과
                  </label>
                  <Textarea
                    id="outcome-{row.id}"
                    class="max-h-40 flex-1"
                    maxlength={OUTCOME_MAX_LENGTH}
                    disabled={deleted}
                    bind:value={
                      () => draft.outcome,
                      (outcome) => viewer.updateDraft(row.id, { outcome })
                    }
                  />
                </div>
              </div>
            </div>
          {:else if row.kind === "focus" && (row.goal || row.outcome)}
            <div role="cell" class={cn("mt-2 basis-full", detailsIndentClass)}>
              <dl class="flex flex-col gap-1 wrap-break-word break-keep">
                {#if row.goal}
                  <div class="flex items-baseline gap-2">
                    <dt class="w-8 shrink-0 text-xs text-muted-foreground">
                      목표
                    </dt>
                    <dd class="min-w-0 flex-1 font-medium">{row.goal}</dd>
                  </div>
                {/if}
                {#if row.outcome}
                  <div class="flex items-baseline gap-2">
                    <dt class="w-8 shrink-0 text-xs text-muted-foreground">
                      결과
                    </dt>
                    <dd class="min-w-0 flex-1 whitespace-pre-line">
                      {row.outcome}
                    </dd>
                  </div>
                {/if}
              </dl>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>

<!-- 삭제는 편집을 저장할 때 반영하고, 그 전에는 복원 버튼으로 되돌릴 수 있다. -->
<AlertDialog.Root bind:open={deleteDialogOpen}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>
        {#if deleteTarget}
          {deleteTarget.startTime}에 시작한 {deleteTarget.plannedMinutes}분 {getKindLabel(
            deleteTarget,
          )} 세션을 삭제할까요?
        {/if}
      </AlertDialog.Title>
      <AlertDialog.Description class="break-keep">
        변경사항을 저장할 때 삭제되며, 저장하기 전까지 복원할 수 있습니다.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>취소</AlertDialog.Cancel>
      <AlertDialog.Action
        variant="destructive"
        onclick={() => {
          if (deleteTarget) viewer.setDeleted(deleteTarget.id, true);
          // bits-ui의 Action은 창을 닫지 않으므로 직접 닫는다.
          deleteDialogOpen = false;
        }}
      >
        삭제
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
