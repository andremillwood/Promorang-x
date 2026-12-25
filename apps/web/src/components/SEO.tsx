import { Helmet } from 'react-helmet-async';
import { localizePath, localeFromPath } from '@/i18n/locale-routing';
import type { Locale } from '@/i18n/translations';
import { seoCanonicalPath, seoTranslatedMetadata, seoEquivalentLocales, seoDocumentLocale, isSourceOnlySeo } from '@/lib/seo-locale-policy.mjs';

interface SEOProps {
    title: string;
    description: string;
    name?: string;
    type?: string;
    image?: string;
    imageAlt?: string;
    imageType?: string;
    imageWidth?: number;
    imageHeight?: number;
    url?: string;
    schema?: Record<string, any>;
    noindex?: boolean;
}

const SITE = "https://www.promorang.co";
const pageTypes = new Set(["WebPage", "CollectionPage", "Event", "Place", "Article", "CreativeWork", "TouristAttraction", "LocalBusiness", "Offer", "Product", "ProfilePage"]);
function normalizeSeoSchema(
    input: SEOProps["schema"], canonical: string, path: string, locale: Locale,
    title: string, description: string, translated: boolean, noindex: boolean,
) {
    const normalizeNode = (node: Record<string, any>, root = false) => {
        if (!node || typeof node !== "object" || !pageTypes.has(node["@type"])) return node;
        let pageUrl = false;
        if (typeof node.url === "string") {
            try {
                const parsed = new URL(node.url, SITE);
                pageUrl = parsed.origin === SITE && seoCanonicalPath(parsed.pathname) === path;
            } catch { /* Keep unrelated or invalid entity URL untouched. */ }
        } else if (root) {
            pageUrl = true;
        }
        if (!pageUrl) return node;
        const result: Record<string, any> = { ...node, url: canonical, inLanguage: locale };
        if (typeof node["@id"] === "string") {
            try {
                const id = new URL(node["@id"], SITE);
                if (id.origin === SITE && seoCanonicalPath(id.pathname) === path) result["@id"] = canonical + id.hash;
            } catch { /* Preserve independently provided entity identifiers. */ }
        } else if (node["@type"] === "Event") {
            result["@id"] = canonical + "#event";
        }
        if (translated) { result.name = title; result.description = description; }
        return result;
    };
    if (input) {
        if (Array.isArray(input["@graph"])) return { ...input, "@graph": input["@graph"].map(node => normalizeNode(node)) };
        return normalizeNode(input, true);
    }
    if (noindex) return undefined;
    if (path === "/") {
        return { "@context": "https://schema.org", "@graph": [
            { "@type": "WebSite", "@id": SITE + "/#website", name: "Promorang", url: SITE + "/" },
            { "@type": "Organization", "@id": SITE + "/#organization", name: "Promorang", url: SITE + "/", logo: SITE + "/promorang-favicon-v2.png" },
            { "@type": "WebPage", "@id": canonical + "#webpage", url: canonical, name: title, description, inLanguage: locale, isPartOf: { "@id": SITE + "/#website" } },
        ] };
    }
    // Do not invent product/Event structured data for missing or date-only
    // evidence. A plain localized document is safe for reviewed content only.
    if (translated || seoEquivalentLocales(path).length > 1 || isSourceOnlySeo(path)) return {
        "@context": "https://schema.org", "@type": path.startsWith("/discover") || path === "/shop" || path === "/scenes" ? "CollectionPage" : "WebPage",
        url: canonical, name: title, description, inLanguage: locale,
    };
    return undefined;
}
export default function SEO({
    title,
    description,
    name = 'Promorang',
    type = 'website',
    image,
    imageAlt,
    imageType,
    imageWidth,
    imageHeight,
    url,
    schema,
    noindex = false,
}: SEOProps) {
    const site = 'https://www.promorang.co';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
    const locale: Locale = localeFromPath(pathname) || 'en';
    const sourceUrl = url || (typeof window !== 'undefined' ? window.location.href : undefined);
    let parsedUrl: URL | null = null;
    try { parsedUrl = new URL(sourceUrl || pathname, site); } catch { /* Invalid input has no canonical. */ }
    const absoluteImage = (() => {
        try {
            const candidate = new URL(image || '/og-image.png', site);
            return ['http:', 'https:'].includes(candidate.protocol) ? candidate.href : site + '/og-image.png';
        } catch { return site + '/og-image.png'; }
    })();
    const canonicalPath = parsedUrl ? seoCanonicalPath(parsedUrl.pathname) : null;
    const documentLocale = (canonicalPath ? seoDocumentLocale(canonicalPath, locale) : locale) as Locale;
    const localizedUrl = canonicalPath ? `${site}${localizePath(canonicalPath, documentLocale)}` : undefined;
    const equivalentLocales = canonicalPath ? seoEquivalentLocales(canonicalPath) as Locale[] : [];
    const emitAlternates = !noindex && equivalentLocales.length > 1 && documentLocale === locale;
    const alternateUrl = (targetLocale: Locale) => canonicalPath
        ? `${site}${localizePath(canonicalPath, targetLocale)}`
        : undefined;
    // Use exactly the same reviewed translated SEO text after hydration;
    // keep the source's real content and the caller's unavailable/noindex copy.
    const translated = !noindex && canonicalPath ? seoTranslatedMetadata(canonicalPath, documentLocale) : undefined;
    const seoTitle = translated?.[0] || title;
    const seoDescription = translated?.[1] || description;
    const siteTitle = seoTitle === 'Promorang' ? seoTitle : `${seoTitle} | Promorang`;
    const structuredData = localizedUrl && canonicalPath
        ? normalizeSeoSchema(schema, localizedUrl, canonicalPath, documentLocale, seoTitle, seoDescription, Boolean(translated), noindex)
        : schema;
    const openGraphLocales: Record<Locale, string> = { en: 'en_US', 'es-419': 'es_419', 'pt-BR': 'pt_BR' };

    return (
        <Helmet>
            {/* Standard metadata tags */}
            <title>{siteTitle}</title>
            <meta name='description' content={seoDescription} />
            <meta name="robots" content={noindex ? "noindex, follow" : "index, follow, max-image-preview:large"} />
            <meta property="og:site_name" content={name} />
            {localizedUrl && <link rel="canonical" href={localizedUrl} />}
            {emitAlternates && <link rel="alternate" hrefLang="x-default" href={alternateUrl('en')} />}
            {emitAlternates && equivalentLocales.map(targetLocale =>
                <link key={targetLocale} rel="alternate" hrefLang={targetLocale} href={alternateUrl(targetLocale)} />
            )}

            {/* Open Graph tags */}
            <meta property="og:type" content={type} />
            <meta property="og:locale" content={openGraphLocales[documentLocale]} />
            <meta property="og:title" content={seoTitle} />
            <meta property="og:description" content={seoDescription} />
            {absoluteImage && <meta property="og:image" content={absoluteImage} />}
            {absoluteImage && <meta property="og:image:secure_url" content={absoluteImage} />}
            {image && imageAlt && <meta property="og:image:alt" content={imageAlt} />}
            {image && imageType && <meta property="og:image:type" content={imageType} />}
            {image && imageWidth ? <meta property="og:image:width" content={String(imageWidth)} /> : null}
            {image && imageHeight ? <meta property="og:image:height" content={String(imageHeight)} /> : null}
            {localizedUrl && <meta property="og:url" content={localizedUrl} />}

            {/* Twitter tags */}
            <meta name="twitter:site" content="@promorang" />
            <meta name="twitter:creator" content="@promorang" />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={seoTitle} />
            <meta name="twitter:description" content={seoDescription} />
            {absoluteImage && <meta name="twitter:image" content={absoluteImage} />}
            {image && imageAlt && <meta name="twitter:image:alt" content={imageAlt} />}

            {/* Structured Data (JSON-LD) */}
            {structuredData && (
                <script type="application/ld+json">
                    {JSON.stringify(structuredData).replace(/</g, "\\u003c")}
                </script>
            )}

            {/* @ts-expect-error: Helmet type mismatch with React 18 */}
        </Helmet>
    );
}
