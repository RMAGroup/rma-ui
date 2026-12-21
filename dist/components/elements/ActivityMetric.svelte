<script lang="ts">
  import { formatNumber } from '../../util/formatNumber';

  interface Props {
    label: string;
    value: number;
    onclick: () => void;
  }

  let { label, value, onclick }: Props = $props();
</script>

<button class="activity-metric" {onclick}>
  <span class="activity-metric__value">{formatNumber(value)}</span>
  <span class="activity-metric__label">{label}</span>
</button>
