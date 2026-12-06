// @ts-check

import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import { SITE_URL } from './src/consts';

const siteURL = new URL(process.env.SITE_URL ?? SITE_URL);
if (
	!['https:', 'http:'].includes(siteURL.protocol) ||
	siteURL.username ||
	siteURL.password ||
	siteURL.pathname !== '/' ||
	siteURL.search ||
	siteURL.hash
) {
	throw new Error('SITE_URL muss eine absolute HTTP(S) Root-Domain ohne Zugangsdaten sein.');
}
const site = siteURL.href;

// https://astro.build/config
export default defineConfig({
	site,
	i18n: {
		locales: ['de', 'en'],
		defaultLocale: 'de',
	},
	markdown: {
		processor: unified(),
	},
	integrations: [sitemap()],
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
