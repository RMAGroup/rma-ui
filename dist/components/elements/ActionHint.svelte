<script lang="ts">
  // WHY: one line, never wrapping, in a row that keeps the primary Button's height, so the hint
  // appearing never moves the footer.

  interface Props {
    text: string;
    title?: string;
  }

  let { text, title }: Props = $props();
</script>

<span class="action-hint" title={title ? `${text}\n${title}` : text} data-testid="action-hint">
  <span class="action-hint__text">{text}</span>
</span>
