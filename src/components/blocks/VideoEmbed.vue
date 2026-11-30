<script setup lang="ts">
import { computed } from 'vue'
import { defineBlock } from '@bagelink/blox'
import { $, defineSchema } from '@bagelink/vue'

const yesNo = [
	{ label: 'Yes', value: true },
	{ label: 'No', value: false },
]

defineBlock({
	name: 'VideoEmbed',
	label: 'Full-width video player',
	category: 'media',
	icon: 'play_circle',
	schema: defineSchema({
		src: $.text('Video URL or embed URL', { helpText: 'YouTube, Vimeo, or a direct embed URL.' }),
		ratio: $.select('Aspect ratio', [
			{ label: '16:9', value: '16:9' },
			{ label: '4:3', value: '4:3' },
			{ label: '1:1', value: '1:1' },
			{ label: '9:16', value: '9:16' },
		], { default: '16:9', display: 'btn' }),
		title: $.text('Accessible title', { default: 'Embedded video' }),
		autoplay: $.select('Autoplay', [
			{ label: 'On', value: true },
			{ label: 'Off', value: false },
		], { default: false, display: 'btn', helpText: 'Most browsers require mute for autoplay.' }),
		mute: $.select('Start muted', yesNo, { default: true, display: 'btn' }),
		loop: $.select('Loop', [
			{ label: 'On', value: true },
			{ label: 'Off', value: false },
		], { default: false, display: 'btn' }),
		controls: $.select('Player controls', [
			{ label: 'Show', value: true },
			{ label: 'Hide', value: false },
		], { default: true, display: 'btn' }),
		// Hidden: inline playback is what every phone needs; no design decision here.
		playsinline: $.select('Play inline on mobile', [
			{ label: 'On', value: true },
			{ label: 'Off', value: false },
		], { default: true, display: 'btn' }).hidden(),
		// Hidden: YouTube deprecated it, and the embed sets it unconditionally.
		modestbranding: $.select('Minimal YouTube branding', yesNo, {
			default: true,
			display: 'btn',
		}).hidden(),
		rel: $.select('Show related videos', [
			{ label: 'No', value: false },
			{ label: 'Yes', value: true },
		], { default: false, display: 'btn' }),
		privacy: $.select('Privacy-enhanced embed', yesNo, { default: true, display: 'btn', helpText: 'Uses youtube-nocookie.com.' }),
		start: $.text('Start at (seconds)', { default: '0' }),
		end: $.text('End at (seconds)', { default: '0' }),
		color: $.text('Player accent color', { default: '', helpText: 'YouTube hex color without #, e.g. ff0000.' }),
	}),
})

const props = defineProps<{
	src?: string
	title?: string
	ratio?: string
	autoplay?: boolean
	mute?: boolean
	loop?: boolean
	controls?: boolean
	playsinline?: boolean
	modestbranding?: boolean
	rel?: boolean
	privacy?: boolean
	start?: string | number
	end?: string | number
	color?: string
	overlap?: string
}>()

function youtubeId(value: string): string | null {
	try {
		const url = new URL(value)
		const host = url.hostname.replace(/^www\./, '')
		if (host === 'youtu.be') return url.pathname.slice(1).split('/')[0] || null
		if (host.endsWith('youtube.com')) {
			if (url.pathname === '/watch') return url.searchParams.get('v')
			const match = url.pathname.match(/^\/(embed|shorts|live)\/([\w-]{11})/)
			return match?.[2] ?? null
		}
	} catch {
		if (/^[\w-]{11}$/.test(value)) return value
	}
	return null
}

function numberProp(value: unknown): number {
	const parsed = Number(value)
	return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0
}

const embedSrc = computed(() => {
	const raw = String(props.src || '').trim()
	if (!raw) return ''
	const id = youtubeId(raw)
	if (!id) {
		try {
			const url = new URL(raw)
			return url.protocol === 'https:' ? url.href : ''
		} catch {
			return ''
		}
	}

	const params = new URLSearchParams()
	if (props.autoplay) params.set('autoplay', '1')
	if (props.mute) params.set('mute', '1')
	if (props.loop) {
		params.set('loop', '1')
		params.set('playlist', id)
	}
	if (props.controls === false) params.set('controls', '0')
	if (props.playsinline !== false) params.set('playsinline', '1')
	if (props.modestbranding !== false) params.set('modestbranding', '1')
	if (props.rel === false) params.set('rel', '0')
	const start = numberProp(props.start)
	const end = numberProp(props.end)
	if (start) params.set('start', String(start))
	if (end) params.set('end', String(end))
	const color = String(props.color || '').replace(/^#/, '')
	if (/^[\da-f]{6}$/i.test(color)) params.set('color', color)

	const host = props.privacy === false ? 'www.youtube.com' : 'www.youtube-nocookie.com'
	return `https://${host}/embed/${id}?${params.toString()}`
})

const ratioClass = computed(() => `ratio-${String(props.ratio || '16:9').replace(':', '-')}`)
</script>

<template>
	<section class="blx-video-embed" :class="[ratioClass, { 'embed-overlap': props.overlap === 'overlap' }]">
		<div class="big-vid">
			<iframe
				v-if="embedSrc"
				:src="embedSrc"
				:title="props.title || 'Embedded video'"
				frameborder="0"
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
				allowfullscreen
			/>
		</div>
	</section>
</template>
