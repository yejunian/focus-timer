<script lang="ts">
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";

  interface Props {
    open: boolean;
    /** 창이 다 닫힌 뒤에 부른다. 사용자가 나가기로 했으면 `confirmed`가 true다. */
    onClosed: (confirmed: boolean) => void;
  }

  let { open = $bindable(false), onClosed }: Props = $props();

  let confirmed = false;

  function handleOpenChangeComplete(isOpen: boolean) {
    if (isOpen) {
      confirmed = false;
      return;
    }
    onClosed(confirmed);
  }
</script>

<AlertDialog.Root bind:open onOpenChangeComplete={handleOpenChangeComplete}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>변경사항을 버리고 나갈까요?</AlertDialog.Title>
      <AlertDialog.Description class="break-keep">
        이 페이지에서 나가면 저장하지 않은 변경사항이 사라집니다.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>계속 편집</AlertDialog.Cancel>
      <AlertDialog.Action
        variant="destructive"
        onclick={() => {
          confirmed = true;
          // bits-ui의 Action은 창을 닫지 않으므로 직접 닫는다.
          open = false;
        }}
      >
        나가기
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
