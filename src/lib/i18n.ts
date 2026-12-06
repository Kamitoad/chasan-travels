import { getVisiblePosts, postUrl, type Language } from './posts';

const translatedPaths = new Set(['/', '/about/', '/blog/', '/rss/', '/credits/']);

export function languageFromPath(pathname: string): Language {
	return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'de';
}

export function localizedPath(path: string, language: Language) {
	return language === 'en' ? `/en${path === '/' ? '/' : path}` : path;
}

export async function alternateLanguagePath(pathname: string) {
	const language = languageFromPath(pathname);
	const germanPath = language === 'en' ? pathname.replace(/^\/en(?=\/|$)/, '') || '/' : pathname;
	const normalized = germanPath.endsWith('/') ? germanPath : `${germanPath}/`;
	const alternate = language === 'en' ? normalized : localizedPath(normalized, 'en');
	if (translatedPaths.has(normalized)) return alternate;
	if (!normalized.startsWith('/blog/')) return undefined;
	const otherLanguage = language === 'en' ? 'de' : 'en';
	const translations = await getVisiblePosts(otherLanguage);
	return translations.some((post) => postUrl(post.id, otherLanguage) === alternate)
		? alternate
		: undefined;
}
