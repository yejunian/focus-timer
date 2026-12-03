<script lang="ts">
  import {
    CONCENTRATION_LEVELS,
    type Concentration,
  } from "#lib/timer/history.js";

  interface Props {
    /** 라디오 버튼 묶음의 이름. 표의 행마다 달라야 한다. */
    name: string;
    value: Concentration;
    disabled?: boolean;
    /** 묶음의 이름표 요소 id */
    labelledby: string;
    onValueChange: (value: Concentration) => void;
  }

  let { name, value, disabled, labelledby, onValueChange }: Props = $props();

  /** 양 끝 단계의 뜻. 스크린 리더는 숫자와 함께 읽는다. */
  const levelMeanings: Partial<Record<Concentration, string>> = {
    1: "낮음",
    5: "높음",
  };
</script>

<!-- 집중 마무리 창의 집중도 선택과 같은 모양을 작게 줄였다.
     기본 라디오 버튼을 투명하게 덮어 씌워 키보드 조작을 그대로 쓴다. -->
<div role="radiogroup" aria-labelledby={labelledby} class="flex gap-1">
  {#each CONCENTRATION_LEVELS as level (level)}
    <label
      class="relative flex h-8 w-9 items-center justify-center rounded-md border text-sm font-medium tabular-nums transition-colors select-none not-has-checked:border-input not-has-checked:hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none dark:not-has-checked:bg-input/30 dark:not-has-checked:hover:bg-input/50"
    >
      <input
        type="radio"
        {name}
        value={level}
        checked={value === level}
        {disabled}
        class="absolute inset-0 cursor-pointer appearance-none opacity-0"
        onchange={() => onValueChange(level)}
      />
      {level}
      {#if levelMeanings[level]}
        <span class="sr-only">({levelMeanings[level]})</span>
      {/if}
    </label>
  {/each}
</div>
