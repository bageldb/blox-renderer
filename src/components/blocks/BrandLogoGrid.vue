<script setup lang="ts">
import { defineBlock } from '@bagelink/blox'
import { $, defineSchema } from '@bagelink/vue'
import { imageField, mediaUrl } from '@/media'
interface Logo { image?: unknown; name?: string; size?: 'large' | 'small' }
defineBlock({
	name: 'BrandLogoGrid', label: 'Partner logos', category: 'content', icon: 'grid_view',
	schema: defineSchema({ title: $.text('Title'), body: $.textarea('Text'), items: $.array('Logos', defineSchema({ name: $.text('Name'), image: imageField(), size: $.select('Size', ['large', 'small'], { default: 'small' }) }), { allowReorder: true }) }),
})
const props = defineProps<{ title?: string; body?: string; items?: Logo[] }>()
</script>
<template>
	<section class="blx-brand-logo-grid">
		<h3 class="brand-title">{{ props.title }}</h3><p class="brand-body">{{ props.body }}</p>
		<img v-for="(logo, i) in (props.items || []).filter(item => item.size === 'large')" :key="i" :src="mediaUrl(logo.image)" :alt="logo.name || ''" class="partner-logo big" />
		<div class="small-logos-wrap"><img v-for="(logo, i) in (props.items || []).filter(item => item.size !== 'large')" :key="i" :src="mediaUrl(logo.image)" :alt="logo.name || ''" class="partner-logo" /></div>
	</section>
</template>
