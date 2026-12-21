<script lang="ts">
  import { toast } from '../../util/toast.svelte';
</script>

{#if toast.message}
  <div class="toast" data-testid="toast">{toast.message}</div>
{/if}
