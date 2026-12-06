import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { SITE_ALTERNATE_NAMES, SITE_AUTHOR, SITE_TITLE, SITE_URL } from '../src/consts.ts';
import { serializeJsonLd } from '../src/lib/seo.ts';

const origin = new URL(process.argv[2] ?? SITE_URL).origin;
const dist = resolve('dist');
const decode = (value) =>
	value
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'");
const attributes = (tag) =>
	Object.fromEntries(
		[...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, decode(value)]),
	);

function htmlFiles(directory) {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const file = join(directory, entry.name);
		return entry.isDirectory() ? htmlFiles(file) : entry.name.endsWith('.html') ? [file] : [];
	});
}

const pages = htmlFiles(dist).map((file) => {
	const html = readFileSync(file, 'utf8');
	const links = [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => attributes(tag));
	const canonical = links.filter((link) => link.rel === 'canonical');
	assert.equal(canonical.length, 1, file);
	assert.equal(new URL(canonical[0].href).origin, origin, file);
	assert.equal(new URL(canonical[0].href).search, '', file);
	return { file, html, links, url: canonical[0].href };
});
const byURL = new Map(pages.map((page) => [page.url, page]));
let articles = 0;
let translations = 0;

for (const { file, html, links, url } of pages) {
	const path = new URL(url).pathname;
	const language = path.startsWith('/en/') ? 'en' : 'de';
	const otherLanguage = language === 'en' ? 'de' : 'en';
	const otherURL = new URL(language === 'en' ? path.slice(3) : '/en' + path, origin).href;
	const meta = [...html.matchAll(/<meta\b[^>]*>/g)].map(([tag]) => attributes(tag));
	const oneMeta = (key, value) => {
		const matches = meta.filter((tag) => tag[key] === value);
		assert.equal(matches.length, 1, file + ' ' + value);
		return matches[0].content;
	};
	assert.equal(oneMeta('property', 'og:url'), url);
	assert.equal(oneMeta('property', 'og:site_name'), SITE_TITLE);
	assert.equal(oneMeta('property', 'og:locale'), language === 'en' ? 'en_CA' : 'de_DE');
	assert.ok(oneMeta('name', 'description'));
	assert.equal([...html.matchAll(/<title>/g)].length, 1);
	const alternates = links.filter((link) => link.hreflang);
	assert.equal(
		alternates.filter((link) => link.hreflang === language && link.href === url).length,
		1,
	);
	if (byURL.has(otherURL)) {
		assert.equal(alternates.length, 2, file);
		assert.ok(alternates.some((link) => link.hreflang === otherLanguage && link.href === otherURL));
		assert.ok(
			byURL.get(otherURL).links.some((link) => link.hreflang === language && link.href === url),
		);
		assert.equal(oneMeta('property', 'og:locale:alternate'), language === 'en' ? 'de_DE' : 'en_CA');
		translations++;
	} else {
		assert.equal(alternates.length, 1, file);
		assert.ok(!meta.some((tag) => tag.property === 'og:locale:alternate'));
	}
	const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(
		([, tag]) => attributes(tag).type === 'application/ld+json',
	);
	assert.equal(scripts.length, 1, file);
	const data = JSON.parse(scripts[0][2]);
	assert.equal(data['@context'], 'https://schema.org');
	const graph = data['@graph'];
	const people = graph.filter((entity) => entity['@type'] === 'Person');
	assert.equal(people.length, 1);
	assert.equal(people[0]['@id'], origin + '/#author');
	assert.equal(people[0].name, SITE_AUTHOR);
	assert.ok(byURL.has(people[0].url));
	const websites = graph.filter((entity) => entity['@type'] === 'WebSite');
	if (path === '/' || path === '/en/') {
		assert.equal(websites.length, 1);
		assert.equal(websites[0]['@id'], origin + '/#website');
		assert.equal(websites[0].url, origin + '/');
		assert.equal(websites[0].name, SITE_TITLE);
		assert.deepEqual(websites[0].alternateName, [...SITE_ALTERNATE_NAMES]);
		assert.deepEqual(websites[0].inLanguage, ['de', 'en']);
		assert.equal(websites[0].publisher['@id'], people[0]['@id']);
		assert.ok(html.includes(SITE_AUTHOR));
	} else {
		assert.equal(websites.length, 0);
	}
	const postings = graph.filter((entity) => entity['@type'] === 'BlogPosting');
	if (/^\/(en\/)?blog\/.+\/$/.test(path)) {
		assert.equal(postings.length, 1, file);
		const article = postings[0];
		assert.equal(oneMeta('property', 'og:type'), 'article');
		assert.equal(article['@id'], url + '#article');
		assert.equal(article.author['@id'], people[0]['@id']);
		assert.equal(article.isPartOf['@id'], origin + '/#website');
		assert.equal(article.mainEntityOfPage['@id'], url);
		assert.equal(article.inLanguage, language);
		assert.equal(article.description, oneMeta('name', 'description'));
		assert.ok(article.headline);
		const slug = path.replace(/^\/(en\/)?blog\//, '').replace(/\/$/, '');
		const source = readFileSync(
			join('src/content/blog', language === 'en' ? 'en' : '', slug + '.md'),
			'utf8',
		);
		const { frontmatter } = parseFrontmatter(source);
		assert.equal(article.headline, frontmatter.title);
		assert.equal(article.datePublished, new Date(frontmatter.pubDate).toISOString());
		assert.equal(
			article.dateModified,
			frontmatter.updatedDate ? new Date(frontmatter.updatedDate).toISOString() : undefined,
		);
		assert.equal(Boolean(article.image), Boolean(frontmatter.heroImage));
		if (article.image) {
			assert.equal(article.image, oneMeta('property', 'og:image'));
			assert.equal(new URL(article.image).origin, origin);
			assert.ok(existsSync(join(dist, decodeURIComponent(new URL(article.image).pathname))));
		}
		articles++;
	} else {
		assert.equal(postings.length, 0);
		assert.equal(oneMeta('property', 'og:type'), 'website');
	}
}

const sitemapIndex = readFileSync(join(dist, 'sitemap-index.xml'), 'utf8');
const sitemapURLs = [...sitemapIndex.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
for (const url of sitemapURLs) {
	assert.equal(new URL(url).origin, origin);
	const sitemap = readFileSync(join(dist, new URL(url).pathname), 'utf8');
	for (const [, location] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
		assert.ok(byURL.has(decode(location)), location);
	}
}
const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap-index.xml'));
assert.ok(robots.includes('Allow: /'));
const unsafe = { headline: '</script><script>alert("test")</script>&<>\u2028\u2029' };
const serialized = serializeJsonLd(unsafe);
assert.ok(!/[<>&\u2028\u2029]/.test(serialized));
assert.deepEqual(JSON.parse(serialized), unsafe);
console.log(
	`SEO verified: ${pages.length} HTML pages, ${articles} articles, ${translations / 2} language pairs, sitemap, robots.txt and injection-safe JSON-LD.`,
);
