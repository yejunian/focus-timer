<script lang="ts">
  import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left";
  import { tick } from "svelte";
  import { beforeNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import DayStartSelect from "#lib/components/history/day-start-select.svelte";
  import DayView from "#lib/components/history/day-view.svelte";
  import HistoryTransfer from "#lib/components/history/history-transfer.svelte";
  import LeaveEditDialog from "#lib/components/history/leave-edit-dialog.svelte";
  import WeeksView from "#lib/components/history/weeks-view.svelte";
  import { Button } from "#lib/components/ui/button/index.js";
  import * as Tabs from "#lib/components/ui/tabs/index.js";
  import type { DayNumber } from "#lib/history/day.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const viewer = $derived(data.viewer);

  let view = $state("day");
  let dayHeading = $state<HTMLElement | null>(null);

  // 누른 날짜 칸은 숨겨지는 4주 보기에 있으므로, 일간 보기의 날짜 제목으로 초점을 옮긴다.
  async function openDay(day: DayNumber) {
    await viewer.showDay(day);
    view = "day";
    await tick();
    dayHeading?.focus();
  }

  // 기록을 편집하는 동안 페이지를 떠나려 하면 먼저 묻는다.
  let leaveDialogOpen = $state(false);
  /** 사용자가 나가기로 하면 이어서 할 이동 */
  let pendingLeave: (() => void) | null = null;
  /** 나가기로 한 뒤의 이동은 다시 묻지 않는다. */
  let leaving = false;

  beforeNavigate((navigation) => {
    if (!viewer.editing || leaving) return;
    // 탭을 닫거나 새로고침하는 등 문서를 떠나는 이동(leave)은 취소하면 브라우저가 직접 묻는다.
    navigation.cancel();
    const { to, type } = navigation;
    if (type === "leave" || !to) return;
    pendingLeave =
      type === "popstate"
        ? () => history.go(navigation.delta)
        : navigation.willUnload
          ? () => location.assign(to.url)
          : () => void goto(to.url);
    leaveDialogOpen = true;
  });

  // 대화상자를 연 채로 페이지를 없애면 화면 잠금이 남을 수 있으므로, 닫힌 뒤에 이동한다.
  function handleLeaveDialogClosed(confirmed: boolean) {
    const leave = pendingLeave;
    pendingLeave = null;
    if (!confirmed || !leave) return;
    leaving = true;
    leave();
  }
</script>

<svelte:head>
  <title>지난 기록 · 집중 타이머</title>
</svelte:head>

<main
  class="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 short:gap-4 short:py-4"
>
  <header
    class="flex flex-col items-start gap-2 short:flex-row short:items-center short:gap-3"
  >
    <Button
      variant="ghost"
      href={resolve("/")}
      class="-ml-2.5 text-muted-foreground"
    >
      <ArrowLeftIcon />
      타이머
    </Button>
    <h1 class="text-2xl font-semibold sm:text-3xl short:text-xl">지난 기록</h1>
  </header>

  <!-- 숨긴 보기도 DOM에 남는다. 보기 안에 초점을 받는 버튼이 있으므로 보기 자체는 탭 순서에서 뺀다. -->
  <Tabs.Root bind:value={view} class="gap-4">
    <Tabs.List class="w-full sm:w-64">
      <!-- 편집하는 동안에는 다른 보기로 옮길 수 없다. -->
      <Tabs.Trigger value="day" disabled={viewer.editing}>일간</Tabs.Trigger>
      <Tabs.Trigger value="weeks" disabled={viewer.editing}>4주</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="day" tabindex={-1}>
      <DayView {viewer} bind:heading={dayHeading} />
    </Tabs.Content>
    <Tabs.Content value="weeks" tabindex={-1}>
      <WeeksView {viewer} onSelectDay={openDay} />
    </Tabs.Content>
  </Tabs.Root>

  <!-- 편집하는 동안에는 날짜가 바뀌거나 기록이 새로 들어오지 않도록 설정과 가져오기를 잠근다. -->
  <footer
    class="mt-auto flex flex-col gap-6 border-t pt-6 short:gap-4 short:pt-4"
  >
    <DayStartSelect
      value={viewer.dayStartHour}
      disabled={viewer.editing}
      onValueChange={(hour) => viewer.setDayStartHour(hour)}
    />
    <HistoryTransfer {viewer} disabled={viewer.editing} />
  </footer>
</main>

<LeaveEditDialog
  bind:open={leaveDialogOpen}
  onClosed={handleLeaveDialogClosed}
/>
