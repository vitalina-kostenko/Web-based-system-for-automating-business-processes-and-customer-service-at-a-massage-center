import type { MetadataRoute } from "next";
import { listLocations } from "@/entities/location";
import { listMasterDirectory } from "@/entities/master";
import { LOCALES } from "@/shared/i18n/locales.constants";
import { localizePath } from "@/shared/i18n/locale-path.util";
import { languageLinks } from "@/shared/services/seo/page-meta.util";
import { siteUrl } from "@/shared/services/seo/site-url.util";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [masters, locations] = await Promise.all([listMasterDirectory(), listLocations()]);
  const cities = locations.filter((location) => masters.some((master) => master.locationId === location.id));

  const paths = [
    "/",
    "/masters",
    "/partners",
    "/privacy",
    ...cities.map((location) => `/masters?city=${location.id}`),
    ...masters.map((master) => `/masters/${master.id}`),
  ];

  return paths.flatMap((path) => {
    const languages = Object.fromEntries(Object.entries(languageLinks(path)).map(([locale, link]) => [locale, `${base}${link}`]));

    return LOCALES.map((locale) => ({ url: `${base}${localizePath(path, locale)}`, alternates: { languages } }));
  });
}
