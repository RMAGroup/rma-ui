<script lang="ts">
  import { rmaUi, type PersonNameProps } from '../../rmaUi';
  import { truncateText } from '../../util/formatDate';
  import { shortPersonName } from '../../util/shortPersonName';

  // WHY: the one seam for a person's name: tables, panels and field grids render here. An app with a
  // person page passes its own PersonName (configureRmaUi `components`), which then draws every name;
  // without one a name is plain text.

  let props: PersonNameProps = $props();
  const AppPersonName = $derived(rmaUi().components.PersonName);
  const shown = $derived(props.short ? shortPersonName(props.name) : props.name);
</script>

{#if AppPersonName}
  <AppPersonName {...props} />
{:else}
  <span class={props.class}>
    {#if props.truncate}
      {@const t = truncateText(shown, props.truncate)}
      <span title={t.clipped || shown !== props.name ? props.name : undefined}>{t.display}</span>
    {:else if shown !== props.name}
      <span title={props.name}>{shown}</span>
    {:else}
      {props.name}
    {/if}
  </span>
{/if}
