<template>
	<Transition name="toast">
		<div v-if="visible" class="toast" role="status" aria-live="polite" @mouseenter="pauseDismiss"
			@mouseleave="resumeDismiss">
			<div class="toast-content">
				<span class="toast-text">
					{{ message }}
					<a v-if="actionLabel && actionHref" :href="actionHref" target="_blank" rel="noopener noreferrer"
						class="toast-link" @click="handleAction">{{ actionLabel }}</a>
				</span>
				<button v-if="dismissible" type="button" class="toast-close" aria-label="Dismiss notification"
					@click="handleDismiss">
					<Icon name="close" aria-hidden="true" />
				</button>
			</div>
		</div>
	</Transition>
</template>

<script>
import { watch, onMounted, onUnmounted } from "vue";

export default {
	name: "Toast",
	props: {
		visible: {
			type: Boolean,
			default: false,
		},
		message: {
			type: String,
			default: "",
		},
		actionLabel: {
			type: String,
			default: "",
		},
		actionHref: {
			type: String,
			default: "",
		},
		dismissible: {
			type: Boolean,
			default: false,
		},
		duration: {
			type: Number,
			default: 0,
		},
	},
	emits: ["action", "dismiss"],
	setup(props, { emit }) {
		let timeoutId = null;
		const clearTimer = () => {
			if (timeoutId) {
				clearTimeout(timeoutId);
				timeoutId = null;
			}
		};
		const scheduleAutoDismiss = () => {
			clearTimer();
			if (props.visible && props.duration > 0) {
				timeoutId = setTimeout(() => {
					clearTimer();
					emit("dismiss");
				}, props.duration);
			}
		};
		const pauseDismiss = () => {
			clearTimer();
		};
		const resumeDismiss = () => {
			scheduleAutoDismiss();
		};
		const handleAction = () => {
			clearTimer();
			emit("action");
		};
		const handleDismiss = () => {
			clearTimer();
			emit("dismiss");
		};
		watch(
			() => [props.visible, props.duration],
			() => {
				scheduleAutoDismiss();
			},
		);
		onMounted(() => {
			scheduleAutoDismiss();
		});
		onUnmounted(() => {
			clearTimer();
		});
		return { pauseDismiss, resumeDismiss, handleAction, handleDismiss };
	},
};
</script>

<style scoped>
.toast {
	position: fixed;
	top: 1vh;
	left: 50%;
	transform: translateX(-50%);
	z-index: 10000;
	display: flex;
	justify-content: center;
	align-items: center;
	pointer-events: none;
}

.toast-content {
	pointer-events: auto;
	display: inline-flex;
	align-items: center;
	gap: 10px;
	background: color-mix(in srgb, var(--color-secondary-background), transparent 15%);
	backdrop-filter: blur(12px);
	-webkit-backdrop-filter: blur(12px);
	border: 1px solid var(--color-border-line);
	border-radius: 8px;
	padding: 8px 16px;
}

.toast-text {
	font-size: 0.85rem;
	font-family: Satoshi-Medium;
	color: var(--color-primary-text);
	line-height: 1.4;
}

.toast-link {
	color: var(--color-primary-text);
	font-family: Satoshi-Bold;
	margin-left: 6px;
	transition: color 200ms ease;
	cursor: pointer;
}

.toast-link:hover {
	color: var(--color-secondary-text);
}

.toast-link:focus-visible,
.toast-close:focus-visible {
	outline: 2px solid var(--color-primary-text);
	outline-offset: 2px;
	border-radius: 4px;
}

.toast-close {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 24px;
	min-height: 24px;
	padding: 2px;
	margin-right: -6px;
	border: none;
	border-radius: 5px;
	background: transparent;
	color: var(--color-secondary-text);
	cursor: pointer;
	transition: color 150ms ease, background-color 150ms ease;
}

.toast-close:hover {
	color: var(--color-primary-text);
	background: color-mix(in srgb, var(--color-primary-text), transparent 90%);
}

.toast-close :deep(svg) {
	width: 0.9rem;
	height: 0.9rem;
}

/* Transition Animations */
.toast-enter-active,
.toast-leave-active {
	transition: all 200ms ease;
}

.toast-enter-from,
.toast-leave-to {
	transform: translateY(-1vh) translateX(-50%);
	opacity: 0;
}

@media (prefers-reduced-motion: reduce) {

	.toast-enter-active,
	.toast-leave-active {
		transition: opacity 150ms linear;
	}

	.toast-enter-from,
	.toast-leave-to {
		transform: translateX(-50%);
	}
}
</style>
