<script lang="ts">
  // WHY: a plain <span>, not focusable and with no gate: nothing here can run a command. elements.css
  // gives `.button-picture` the same rules as `button`, so a picture can never drift from the button.
  interface Props {
    label: string;
    primary?: boolean;
    small?: boolean;
  }

  let { label, primary = false, small = false }: Props = $props();
</script>

<span class={['button-picture', { primary, small }]}>{label}</span>
