<script lang="ts">
  // WHY: with no text and no status it renders nothing, never an empty chip. A `status` takes its tone
  // from its mark (STATUS_BADGE_TONE), so a status is never a bare coloured word.

  import StatusMark from './StatusMark.svelte';
  import { STATUS_BADGE_TONE, type StatusDisplay } from '../../util/statusMarks';

  export type BadgeVariant =
    | 'default'
    | 'danger'
    | 'info'
    | 'staging'
    | 'local'
    | 'kind'
    | 'tag'
    | 'waiting'
    | 'done'
    | 'attention';

  interface Props {
    text?: string;
    variant?: BadgeVariant;
    status?: StatusDisplay | null;
    /** WHY: what a short badge means, on hover. */
    title?: string;
  }

  let { text, variant = 'default', status = null, title }: Props = $props();

  const variantClass: Partial<Record<BadgeVariant, string>> = {
    danger: 'panel-chip-danger',
    info: 'panel-chip-info',
    staging: 'panel-chip-env-staging',
    local: 'panel-chip-env-local',
  };

  const SOFT: ReadonlySet<BadgeVariant> = new Set(['kind', 'tag', 'waiting', 'done', 'attention']);
</script>

{#if status}
  <span class="soft-badge soft-badge--{status.mark ? STATUS_BADGE_TONE[status.mark] : 'tag'}" {title}>
    <StatusMark mark={status.mark} label={status.label} />
  </span>
{:else if SOFT.has(variant)}
  {#if text}<span class="soft-badge soft-badge--{variant}" {title}>{text}</span>{/if}
{:else if text}
  <span class="panel-chip {variantClass[variant] ?? ''}" {title}>{text}</span>
{/if}
