<script module lang="ts">
  import type { AppPath, ResolvedAppPath } from '$lib/rmaUi';

  export type OpenRecordPath = Extract<Exclude<AppPath, ResolvedAppPath>, `${string}/:id`>;
</script>

<script lang="ts">
  import Icon from '$lib/components/icons/Icon.svelte';
  import Link from '$lib/components/elements/Link.svelte';

  interface Props {
    path: OpenRecordPath;
    id: number;
  }

  let { path, id }: Props = $props();
</script>

<!-- WHY: every OpenRecordPath ends in /:id, so { id } is its params; the cast only bridges the generic. -->
<Link {path} params={{ id: String(id) } as never} variant="open">
  <Icon name="open" size={12} />
</Link>
