<script setup lang="ts">
import { computed } from 'vue'
import { defineBlock, animationSchema, useBloxAnimation, type BloxAnimationConfig } from '@bagelink/blox'
import { Btn, Icon, defineSchema, $ } from '@bagelink/vue'
import { imageField, mediaUrl } from '../../media'

interface Metric { label?: string; value?: string; delta?: string }
interface Chip { text?: string }
interface Props extends BloxAnimationConfig {
	treatment?: string
	tone?: string
	kicker?: string
	title?: string
	body?: string
	cta_label?: string
	cta_href?: string
	cta2_label?: string
	cta2_href?: string
	image?: unknown
	image_alt?: string
	visual?: string
	chips?: any[]
	metrics?: Metric[]
}

const schema = defineSchema<Props>({
	...animationSchema(),
	treatment: $.select('Treatment', [
		{ label: 'Angle', value: 'angle' },
		{ label: 'Mesh', value: 'mesh' },
		{ label: 'Aurora', value: 'aurora' },
		{ label: 'Centered', value: 'center' },
		{ label: 'Poster', value: 'poster' },
		{ label: 'Split', value: 'split' },
		{ label: 'Editorial', value: 'editorial' },
	], { default: 'angle', display: 'btn' }),
	tone: $.select('Text tone', [
		{ label: 'Auto', value: 'auto' },
		{ label: 'Light', value: 'light' },
		{ label: 'Ink', value: 'ink' },
	], { default: 'auto', display: 'btn' }),
	kicker: $.text('Kicker'),
	title: $.text('Title'),
	body: $.textarea('Text'),
	cta_label: $.text('Button'),
	cta_href: $.text('Button link'),
	cta2_label: $.text('Secondary button'),
	cta2_href: $.text('Secondary link'),
	image: imageField(),
	image_alt: $.text('Alt text'),
	visual: $.select('Visual', [
		{ label: 'None', value: 'none' },
		{ label: 'Image', value: 'image' },
		{ label: 'Dashboard', value: 'dashboard' },
	], { default: 'none', display: 'btn' }),
	chips: $.array('Chips', defineSchema({ text: $.text('Text') }), { collapsible: true, allowReorder: true }),
	metrics: $.array('Metrics', defineSchema({
		label: $.text('Label'),
		value: $.text('Value'),
		delta: $.text('Change'),
	}), { collapsible: true, allowReorder: true }),
})

defineBlock({
	name: 'Stage',
	label: 'Stage',
	icon: 'slideshow',
	category: 'hero',
	order: 9,
	description: 'Brand opening: angled gradient, glow, poster, or editorial.',
	schema,
	defaults: { treatment: 'angle', visual: 'none' },
})

const props = withDefaults(defineProps<Props>(), {
	treatment: 'angle',
	tone: '',
	visual: 'none',
	chips: () => [],
	metrics: () => [],
})
const { style: animStyle, classes: animClasses } = useBloxAnimation(props)

const treatment = computed(() => (props.treatment || 'angle').toLowerCase())
const light = computed(() => {
	const tone = (props.tone || '').toLowerCase()
	if (tone === 'light') return true
	if (tone === 'ink') return false
	return ['angle', 'mesh', 'aurora', 'center'].includes(treatment.value)
})
const isCenter = computed(() => treatment.value === 'center')
const showDash = computed(() => (props.visual || '').toLowerCase() === 'dashboard')
const bars = [42, 58, 46, 72, 63, 84, 70, 91, 66, 96, 78, 100]
const nav = [
	['home', 'Home'],
	['payments', 'Payments'],
	['receipt_long', 'Billing'],
	['groups', 'Customers'],
	['bar_chart', 'Reports'],
]

function parts(title?: string) {
	const src = title || ''
	const out: { text: string; em: boolean }[] = []
	const re = /\*([^*]+)\*/g
	let last = 0
	let match: RegExpExecArray | null
	while ((match = re.exec(src))) {
		if (match.index > last) out.push({ text: src.slice(last, match.index), em: false })
		out.push({ text: match[1] || '', em: true })
		last = match.index + match[0].length
	}
	if (last < src.length) out.push({ text: src.slice(last), em: false })
	return out.length ? out : [{ text: src, em: false }]
}
const titleParts = computed(() => parts(props.title))
function chipText(chip: any): string {
	return typeof chip === 'string' ? chip : chip?.text || ''
}
const chipList = computed(() => (props.chips || []).map(chipText).filter(Boolean))
const metricList = computed(() => (props.metrics || []).filter((m) => m?.value))
</script>

<template>
	<section :class="['stage', `stage-${treatment}`, light ? 'stage-light' : '', animClasses]" :style="animStyle">
		<div class="stage-ground">
			<div :class="['w-1100px mx-auto px-2 m_px-1', isCenter ? 'grid justify-items-center text-center' : (treatment === 'split' || treatment === 'poster' ? 'grid grid-2-col m_grid-wrap-1 gap-3 align-items-center' : 'grid gap-1-5')]">
				<div :class="['grid gap-1-25', isCenter ? 'stage-center-copy justify-items-center' : 'm_justify-items-start']" :style="isCenter ? undefined : (treatment === 'editorial' ? 'max-width: 18em' : 'max-width: 40rem')">
					<img v-if="isCenter && mediaUrl(props.image)" class="stage-center-image" :src="mediaUrl(props.image)" :alt="props.image_alt || ''" />
					<p v-if="props.kicker" class="stage-kicker m-0">{{ props.kicker }}</p>
					<h1 class="stage-title m-0">
						<template v-for="(part, i) in titleParts" :key="i">
							<em v-if="part.em">{{ part.text }}</em><span v-else>{{ part.text }}</span>
						</template>
					</h1>
					<p v-if="props.body" class="stage-body m-0">{{ props.body }}</p>
					<div class="flex gap-1 flex-wrap pt-05">
						<Btn v-if="props.cta_label" size="lg" :value="props.cta_label" :href="props.cta_href || '/'" />
						<Btn v-if="props.cta2_label" size="lg" outline :class="light ? 'stage-ghost' : ''" :value="props.cta2_label" :href="props.cta2_href || '/'" />
					</div>
					<div v-if="chipList.length" class="flex gap-075 flex-wrap pt-1">
						<span v-for="chip in chipList" :key="chip" class="stage-chip">{{ chip }}</span>
					</div>
				</div>
				<div v-if="(treatment === 'split' || treatment === 'poster') && mediaUrl(props.image)" :class="treatment === 'poster' ? 'stage-mascot' : 'frame stage-split-frame'">
					<img :src="mediaUrl(props.image)" :alt="props.image_alt || ''" />
				</div>
			</div>
		</div>

		<figure v-if="treatment === 'editorial' && mediaUrl(props.image)" class="stage-film">
			<img :src="mediaUrl(props.image)" :alt="props.image_alt || ''" />
			<figcaption v-if="props.image_alt">{{ props.image_alt }}</figcaption>
		</figure>

		<div v-if="showDash" class="stage-mock-wrap px-2 m_px-1">
			<div class="stage-mock">
				<aside>
					<p class="semi m-0 mb-1">Atlas</p>
					<div v-for="item in nav" :key="item[1]" class="flex gap-075 align-items-center py-05 txt13 opacity-7">
						<Icon :name="item[0]" :size="1.05" />{{ item[1] }}
					</div>
				</aside>
				<div class="grid gap-1 align-content-start">
					<div class="flex space-between align-items-center">
						<p class="semi m-0">Payments</p>
						<span class="stage-live">Live</span>
					</div>
					<div class="grid grid-wrap-3 m_grid-wrap-1 gap-075">
						<div v-for="(metric, i) in metricList" :key="i" class="stage-metric">
							<span class="txt12 opacity-6">{{ metric.label }}</span>
							<strong>{{ metric.value }}</strong>
							<span v-if="metric.delta" class="txt12 stage-delta">{{ metric.delta }}</span>
						</div>
					</div>
					<div class="stage-chart" aria-hidden="true">
						<i v-for="(h, i) in bars" :key="i" :style="{ height: h + '%' }" />
					</div>
				</div>
			</div>
		</div>
	</section>
</template>
