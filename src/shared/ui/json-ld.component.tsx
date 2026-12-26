import { toJsonLd } from "@/shared/services/seo/structured-data.util";

// interface
type JsonLdProps = { data: object };

// component
export function JsonLd({ data }: JsonLdProps) {
  // return
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />;
}
