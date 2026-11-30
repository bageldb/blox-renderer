import { computed, defineComponent, h, type Component } from 'vue'

export interface SpacingProps {
	space_before?: number | string
	space_after?: number | string
}

/**
 * Spacing values: a number is rem (negatives overlap), a string is a CSS
 * length for backwards compatibility with manifests authored before the
 * numeric field existed (e.g. `"80px"`).
 */
export function normalizeSpacing(value: unknown): string | undefined {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return value === 0 ? undefined : `${value}rem`
	}
	if (typeof value !== 'string') return undefined
	const trimmed = value.trim()
	if (!trimmed || trimmed === '0' || trimmed === '0px') return undefined
	return /^-?\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%)?$/.test(trimmed) ? trimmed : undefined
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
			space_before: { type: [Number, String], default: undefined },
			space_after: { type: [Number, String], default: undefined },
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
