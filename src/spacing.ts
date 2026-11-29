import { computed, defineComponent, h, type Component } from 'vue'

export interface SpacingProps {
	space_before?: string
	space_after?: string
}

/** CSS margin values, including negatives for deliberate overlap. */
export function normalizeSpacing(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined
	const trimmed = value.trim()
	return trimmed && /^-?\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%)?$/.test(trimmed)
		? trimmed
		: undefined
}

/**
 * Wrap a block so its spacing is applied uniformly. A plain wrapper keeps
 * full-bleed sections intact while still allowing negative margins for overlap.
 */
export function withSpacing(component: Component, name = 'BloxBlock') {
	return defineComponent({
		name: `BloxSpacing${name}`,
		inheritAttrs: false,
		props: {
			space_before: { type: String, default: undefined },
			space_after: { type: String, default: undefined },
		},
		setup(props, { attrs }) {
			const style = computed(() => ({
				marginBlockStart: normalizeSpacing(props.space_before),
				marginBlockEnd: normalizeSpacing(props.space_after),
			}))
			return () => h('div', { class: 'blox-spacing', style: style.value }, [h(component, attrs)])
		},
	})
}
