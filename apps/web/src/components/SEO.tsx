import { Helmet } from 'react-helmet-async';
import { localizePath, localeFromPath } from '@/i18n/locale-routing';
import type { Locale } from '@/i18n/translations';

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
    const siteTitle = title === 'Promorang' ? title : `${title} | Promorang`;
    const sourceUrl = url || (typeof window !== 'undefined' ? window.location.href : undefined);
    let parsedUrl: URL | null = null;
    try { parsedUrl = new URL(sourceUrl || pathname, site); } catch { /* Invalid input has no canonical. */ }
    const absoluteImage = (() => {
        try {
            const candidate = new URL(image || '/og-image.png', site);
            return ['http:', 'https:'].includes(candidate.protocol) ? candidate.href : site + '/og-image.png';
        } catch { return site + '/og-image.png'; }
    })();
    const localizedUrl = parsedUrl
        ? `${site}${localizePath(parsedUrl.pathname, locale)}`
        : undefined;
    const alternateUrl = (targetLocale: Locale) => parsedUrl
        ? `${site}${localizePath(parsedUrl.pathname, targetLocale)}`
        : undefined;
    const openGraphLocales: Record<Locale, string> = { en: 'en_US', 'es-419': 'es_419', 'pt-BR': 'pt_BR' };

    return (
        <Helmet>
            {/* Standard metadata tags */}
            <title>{siteTitle}</title>
            <meta name='description' content={description} />
            <meta name="robots" content={noindex ? "noindex, follow" : "index, follow, max-image-preview:large"} />
            <meta property="og:site_name" content={name} />
            {localizedUrl && <link rel="canonical" href={localizedUrl} />}
            {!noindex && alternateUrl('en') && <link rel="alternate" hrefLang="x-default" href={alternateUrl('en')} />}
            {!noindex && alternateUrl('en') && <link rel="alternate" hrefLang="en" href={alternateUrl('en')} />}
            {!noindex && alternateUrl('es-419') && <link rel="alternate" hrefLang="es-419" href={alternateUrl('es-419')} />}
            {!noindex && alternateUrl('pt-BR') && <link rel="alternate" hrefLang="pt-BR" href={alternateUrl('pt-BR')} />}

            {/* Open Graph tags */}
            <meta property="og:type" content={type} />
            <meta property="og:locale" content={openGraphLocales[locale]} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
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
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            {absoluteImage && <meta name="twitter:image" content={absoluteImage} />}
            {image && imageAlt && <meta name="twitter:image:alt" content={imageAlt} />}

            {/* Structured Data (JSON-LD) */}
            {schema && (
                <script type="application/ld+json">
                    {JSON.stringify(schema)}
                </script>
            )}

            {/* @ts-expect-error: Helmet type mismatch with React 18 */}
        </Helmet>
    );
}
