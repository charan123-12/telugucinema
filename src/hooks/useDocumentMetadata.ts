import { useEffect } from 'react';

export interface DocumentMetadataOptions {
  title: string;
  description: string;
  image?: string;
  ogType?: 'website' | 'video.movie' | 'profile';
  jsonLd?: Record<string, unknown>;
}

const DEFAULT_SITE_NAME = 'TFI ARCHIVE';
const JSON_LD_SCRIPT_ID = 'tfi-archive-jsonld';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useDocumentMetadata({
  title,
  description,
  image,
  ogType = 'website',
  jsonLd,
}: DocumentMetadataOptions) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.title = title;

    const canonicalUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', DEFAULT_SITE_NAME);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    if (canonicalUrl) {
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertCanonical(canonicalUrl);
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (image) {
      const absoluteImage =
        image.startsWith('http://') || image.startsWith('https://')
          ? image
          : typeof window !== 'undefined'
            ? `${window.location.origin}${image}`
            : image;
      upsertMeta('property', 'og:image', absoluteImage);
      upsertMeta('name', 'twitter:image', absoluteImage);
    }

    let script = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script');
        script.id = JSON_LD_SCRIPT_ID;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    } else if (script) {
      script.remove();
    }
  }, [title, description, image, ogType, jsonLd]);
}
