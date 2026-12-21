<script lang="ts">
  import Copyable from './Copyable.svelte';

  interface Props {
    kind: 'tel' | 'mailto';
    value: string;
  }

  let { kind, value }: Props = $props();
</script>

<Copyable text={value}><a href="{kind}:{value}">{value}</a></Copyable>
