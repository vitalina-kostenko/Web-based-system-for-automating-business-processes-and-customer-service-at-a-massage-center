import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { LOCALES } from "@/shared/i18n/locales.constants";

// utils
export function siteSchema(base: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: SITE_CONFIG.name,
    url: base,
    description,
    inLanguage: [...LOCALES],
    author: { "@type": "Person", name: SITE_CONFIG.author.name },
  };
}

export function faqSchema(questions: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, url }, index) => ({ "@type": "ListItem", position: index + 1, name, item: url })),
  };
}

export function toJsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
