<script lang="ts">
  let { row }: { col: unknown; row: { mode: string } } = $props();
</script>

<b class="app-cell">{row.mode}</b>
