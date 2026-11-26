<script setup lang="ts">
import { computed, h, inject } from 'vue'
import { readBloxHydration, useGlobalBlock } from '@bagelink/blox'
import { SITE_THEME_KEY, themeCss, themeFromContexts, type SiteThemeProps } from '../theme'
import { themeFontHrefs } from '../fonts'

const { data } = useGlobalBlock<SiteThemeProps>('SiteTheme')
const provided = inject(SITE_THEME_KEY, null)

const theme = computed(() =>
	data.value
	?? provided?.value
	?? themeFromContexts(readBloxHydration()?.route?.resolved?.contexts),
)
const css = computed(() => theme.value ? themeCss(theme.value) : '')
const ThemeStyle = () => css.value ? h('style', css.value) : null

/**
 * Inject one Google Fonts stylesheet per family the theme actually uses.
 * Rendered into the document <head> at SSR so prerendered pages load fonts
 * without JS; the empty theme case renders nothing.
 */
const fontHrefs = computed(() => themeFontHrefs(theme.value))
const FontLinks = () => fontHrefs.value.map((href) => h('link', { rel: 'stylesheet', href }))
</script>

<template>
	<ThemeStyle />
	<Teleport to="head"><FontLinks /></Teleport>
</template>
