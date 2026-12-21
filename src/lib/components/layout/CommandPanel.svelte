<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from '$lib/components/elements/Button.svelte';

	interface Props {
		title?: string;
		subtitle?: string;
		/** WHY: a slideout that asks you to act says "Cancel"; one that only shows things passes "Close". */
		cancelLabel?: string;
		onclose: () => void;
		titleContent?: Snippet;
		subtitleContent?: Snippet;
		headerContent?: Snippet;
		children: Snippet;
		footerActions?: Snippet;
		errorContent?: Snippet;
		headerActions?: Snippet;
		/** WHY: no top padding, so the DataTable's sticky header pins flush to the scroll top. */
		tableBody?: boolean;
	}

	let {
		title,
		subtitle,
		cancelLabel = 'Cancel',
		onclose,
		titleContent,
		subtitleContent,
		headerContent,
		children,
		footerActions,
		errorContent,
		headerActions,
		tableBody = false
	}: Props = $props();
</script>

<div class="command-panel">
	<div class="command-panel__header">
		<div class="command-panel__title-section">
			{#if titleContent}
				<h2 class="is-size-5">{@render titleContent()}</h2>
			{:else if title}
				<h2 class="is-size-5">{title}</h2>
			{/if}
			{#if subtitleContent}
				<div class="command-panel__subtitle">{@render subtitleContent()}</div>
			{:else if subtitle}
				<div class="command-panel__subtitle">{subtitle}</div>
			{/if}
		</div>
		{#if headerActions}
			<div class="command-panel__header-actions">
				{@render headerActions()}
			</div>
		{/if}
		<!-- button-size: own-class - the close button is sized by .command-panel__close-button -->
		<Button ungated class="command-panel__close-button" onclick={onclose}>&times;</Button>
	</div>

	{#if headerContent}
		<div class="command-panel__header-content">
			{@render headerContent()}
		</div>
	{/if}

	<div class="command-panel__body" class:command-panel__body--table={tableBody}>
		{@render children()}
	</div>

	{#if errorContent}
		<div class="command-panel__error">
			{@render errorContent()}
		</div>
	{/if}

	<div class="command-panel__footer">
		<!-- button-size: full - the Cancel button of the panel footer, a dedicated form surface -->
		<Button ungated type="default" onclick={onclose}>{cancelLabel}</Button>
		{#if footerActions}
			<div class="command-panel__footer-actions">
				{@render footerActions()}
			</div>
		{/if}
	</div>
</div>
