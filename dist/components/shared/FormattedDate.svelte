<script lang="ts">
  import { formatServerDate, type DateFormat } from '../../util/formatDate';

  interface Props {
    value: string | null | undefined;
    format?: DateFormat;
    fallback?: string;
  }

  let { value, format = 'yyyy-mm-dd hh:mm', fallback = '' }: Props = $props();

  let formatted = $derived(value ? formatServerDate(value, format) || fallback : fallback);
</script>

<span>{formatted}</span>
