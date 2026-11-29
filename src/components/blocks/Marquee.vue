<script setup lang="ts">
import { computed } from 'vue'
import { defineBlock } from '@bagelink/blox'
import { defineSchema, $ } from '@bagelink/vue'
import { imageField, mediaUrl } from '../../media'

interface MarqueeItem {
	text?: string
	image?: unknown
	link?: string
	alt?: string
}
interface Props {
	items?: (MarqueeItem | string)[]
	speed?: string
	separator?: string
	font_family?: string
	font_weight?: string
	font_size?: string
}

const schema = defineSchema<Props>({
	items: $.array('Items', defineSchema({
		text: $.text('Text'),
		image: imageField('Logo'),
		link: $.text('Link'),
		alt: $.text('Alt text'),
	}), { collapsible: true, allowReorder: true }),
	speed: $.text('Duration (s)', { default: '24' }),
	separator: $.select('Separator', [
		{ label: 'Star', value: 'star' },
		{ label: 'Dot', value: 'dot' },
		{ label: 'Line', value: 'line' },
		{ label: 'None', value: 'none' },
	], { default: 'star', display: 'btn' }),
	font_family: $.select('Font', [
		{ label: 'Display', value: 'display' },
		{ label: 'Body', value: 'body' },
	], { default: 'display', display: 'btn' }),
	font_weight: $.select('Weight', ['400', '500', '600', '700'], { default: '500' }),
	font_size: $.text('Size', { default: '1.4rem' }),
})

defineBlock({
	name: 'Marquee',
	label: 'Marquee',
	icon: 'more_horiz',
	category: 'content',
	order: 16,
	description: 'A looping strip of text, logos, or both — with links and separators.',
	schema,
	defaults: { items: [], speed: '24', separator: 'star', font_family: 'display', font_weight: '500', font_size: '1.4rem' },
})

const props = withDefaults(defineProps<Props>(), {
	items: () => [],
	speed: '24',
	separator: 'star',
	font_family: 'display',
	font_weight: '500',
	font_size: '1.4rem',
})

const normalized = computed<MarqueeItem[]>(() =>
	(props.items ?? []).map((raw) => {
		if (typeof raw === 'string') return { text: raw }
		const item = raw ?? {}
		return {
			text: typeof item.text === 'string' ? item.text : '',
			image: item.image,
			link: typeof item.link === 'string' ? item.link : '',
			alt: typeof item.alt === 'string' ? item.alt : '',
		}
	}).filter((item) => item.text || mediaUrl(item.image)),
)

const duration = computed(() => `${props.speed || '24'}s`)
const separatorGlyph = computed(() => ({ star: '✦', dot: '•', line: '|', none: '' })[props.separator] ?? '✦')
const sectionStyle = computed(() => ({
	'--marquee-font-family': props.font_family === 'body' ? 'var(--bgl-font)' : 'var(--bgl-font-display)',
	'--marquee-font-weight': props.font_weight || '500',
	'--marquee-font-size': props.font_size || '1.4rem',
}))
</script>

<template>
	<section class="marquee" :style="sectionStyle">
		<div class="marquee-track" :style="{ animationDuration: duration }">
			<template v-for="(item, i) in [...normalized, ...normalized]" :key="i">
				<a
					v-if="item.link"
					class="marquee-item"
					:href="item.link"
					target="_blank"
					rel="noopener noreferrer"
				>
					<img v-if="mediaUrl(item.image)" class="marquee-logo" :src="mediaUrl(item.image)" :alt="item.alt || item.text || ''" />
					<span v-if="item.text">{{ item.text }}</span>
				</a>
				<span v-else class="marquee-item">
					<img v-if="mediaUrl(item.image)" class="marquee-logo" :src="mediaUrl(item.image)" :alt="item.alt || item.text || ''" />
					<span v-if="item.text">{{ item.text }}</span>
				</span>
				<span v-if="props.separator !== 'none'" class="marquee-dot" aria-hidden="true">{{ separatorGlyph }}</span>
			</template>
		</div>
	</section>
</template>
