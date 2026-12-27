<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from '$lib/components/elements/Button.svelte';
  import Count from '$lib/components/elements/Count.svelte';
  import Combobox from '$lib/components/elements/Combobox.svelte';
  import DayRangeInput from '$lib/components/elements/DayRangeInput.svelte';
  import StatusText from '$lib/components/elements/StatusText.svelte';
  import TextInput from '$lib/components/elements/TextInput.svelte';
  import ListDownloadButton from './ListDownloadButton.svelte';
  import { nounBeside } from '$lib/reactiveQueryHandlers/listCount';
  import ListTitle from './ListTitle.svelte';
  import type { SubmitFilterView, TableFilterView } from '$lib/views/tableFilterView';

  interface Props {
    filter: TableFilterView;
    submit: SubmitFilterView;
    testid: string;
    placeholder: string;
    ondownload: () => void;
    title?: string;
    notice?: string;
    pageFilter?: boolean;
    before?: Snippet;
    help?: Snippet;
    trailing?: Snippet;
  }

  let { filter, submit, testid, placeholder, ondownload, title, notice, pageFilter = false, before, help, trailing }: Props = $props();

  const countNoun = $derived(nounBeside(title, filter.count?.noun));
  const message = $derived(notice || filter.downloadError);
  const asItems = (options: { value: string; label: string }[]) => options.map((o) => ({ ...o, code: '' }));

  function submitOnEnter(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !submit.problem) submit.submit();
  }
</script>

<div class="submit-filter" data-testid={`${testid}-toolbar`}>
  {#if title}{@render titleLine(title)}{/if}
  <div class="submit-filter__line">
    {@render typeOfFilter()}
    {@render choice()}
    {#if submit.days}
      <DayRangeInput
        name={testid}
        from={submit.days.from}
        to={submit.days.to}
        onchange={submit.setDays}
        onenter={() => !submit.problem && submit.submit()}
      />
    {/if}
    <!-- ui-copy: reviewed - every filter that waits for a button says Submit, never Apply, Go or Search -->
    <Button ungated size="small" testid={`${testid}-submit`} disabled={submit.problem !== ''} onclick={submit.submit}>Submit</Button>
    <span class="submit-filter__text">
      <TextInput
        name={`${testid}-text`}
        testid={`${testid}-text`}
        {placeholder}
        title={placeholder}
        bind:value={filter.text}
        filterFocusTarget={pageFilter}
        clearable
      />
    </span>
    {@render countOrProblem()}
    {#if message}<StatusText {message} variant="danger" />{/if}
    {@render resetAndDownload()}
  </div>
</div>

{#snippet titleLine(text: string)}
  <div class="submit-filter__title-line">
    {#if before}{@render before()}{/if}
    <ListTitle title={text} />
    {#if help}{@render help()}{/if}
    {#if trailing}<span class="submit-filter__end">{@render trailing()}</span>{/if}
  </div>
{/snippet}

{#snippet typeOfFilter()}
  <Combobox
    class="submit-filter__type"
    testid={`${testid}-type`}
    label="Filter by"
    items={asItems(submit.types)}
    value={submit.type}
    showCode={false}
    choice
    onchange={(type) => type !== null && submit.setType(String(type))}
  />
{/snippet}

{#snippet choice()}
  {#if submit.choice?.control === 'list'}
    {#key submit.type}
      <Combobox
        class="submit-filter__value"
        testid={`${testid}-value`}
        label={submit.choice.label}
        items={asItems(submit.choice.items)}
        value={submit.value || null}
        placeholder={submit.choice.label}
        loading={submit.choice.loading}
        showCode={false}
        choice
        onchange={(value) => value !== null && submit.setValue(String(value))}
      />
    {/key}
  {:else if submit.choice}
    <span class="submit-filter__value">
      <TextInput
        type="search"
        name={`${testid}-value`}
        testid={`${testid}-value`}
        title={submit.choice.label}
        placeholder={submit.choice.placeholder}
        value={submit.value}
        oninput={submit.setValue}
        onkeydown={submitOnEnter}
      />
    </span>
  {/if}
{/snippet}

{#snippet countOrProblem()}
  <span class={['submit-filter__count', submit.problem && 'submit-filter__count--problem']} role="status" data-testid={`${testid}-count`}>
    {#if submit.problem}{submit.problem}{:else if filter.count}<Count value={filter.count.shown} total={filter.count.total} noun={countNoun?.one} plural={countNoun?.many} />{/if}
  </span>
{/snippet}

{#snippet resetAndDownload()}
  <span class="submit-filter__end">
    {#if filter.isNarrowed}
      <Button ungated type="link" size="small" testid={`${testid}-reset`} onclick={filter.clear}>Reset</Button>
    {/if}
    <ListDownloadButton {filter} testid={`${testid}-download`} {ondownload} />
  </span>
{/snippet}
