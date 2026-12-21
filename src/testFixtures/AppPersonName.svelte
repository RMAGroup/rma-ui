<script lang="ts">
  import type { PersonNameProps } from '$lib/rmaUi';

  let { id, name }: PersonNameProps = $props();
</script>

<span class="app-person" data-person={id}>{name}</span>
