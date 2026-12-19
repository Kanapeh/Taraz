"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/data/store";
import { setDisplayLocale } from "@/lib/format";
import { LOCALES, localizeDigits, translateUI } from "@/lib/i18n";

type RenderedText = { source: string; rendered: string };

function localizedText(
  current: string,
  history: WeakMap<object, RenderedText> | Map<string, RenderedText>,
  key: object | string,
  locale: ReturnType<typeof useStore.getState>["locale"],
) {
  const previous = history instanceof Map ? history.get(key as string) : history.get(key as object);
  const source = previous && previous.rendered === current ? previous.source : current;
  const translated = translateUI(source, locale);
  const rendered = history instanceof Map ? localizeDigits(translated, locale) : translated;
  if (history instanceof Map) history.set(key as string, { source, rendered });
  else history.set(key as object, { source, rendered });
  return rendered;
}

function localizeNode(
  node: Node,
  locale: ReturnType<typeof useStore.getState>["locale"],
  textHistory: WeakMap<object, RenderedText>,
  attributeHistory: WeakMap<object, Map<string, RenderedText>>,
) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    const localized = localizedText(text, textHistory, node, locale);
    if (localized !== text) node.textContent = localized;
    return;
  }
  if (!(node instanceof Element)) return;
  let attributes = attributeHistory.get(node);
  if (!attributes) {
    attributes = new Map();
    attributeHistory.set(node, attributes);
  }
  for (const attr of ["aria-label", "placeholder", "title", "alt"]) {
    const value = node.getAttribute(attr);
    if (value) {
      const localized = localizedText(value, attributes, attr, locale);
      if (localized !== value) node.setAttribute(attr, localized);
    }
  }
  node.childNodes.forEach((child) => localizeNode(child, locale, textHistory, attributeHistory));
}

export function LocaleBridge() {
  const locale = useStore((state) => state.locale);
  const textHistory = useRef(new WeakMap<object, RenderedText>());
  const attributeHistory = useRef(new WeakMap<object, Map<string, RenderedText>>());

  useEffect(() => {
    const language = LOCALES.find((item) => item.value === locale) ?? LOCALES[0];
    document.documentElement.lang = locale;
    document.documentElement.dir = language.dir;
    setDisplayLocale(locale);
    document.title = locale === "en" ? "Taraz — Accounting for shopkeepers" : locale === "ps-AF" ? "تراز — د دوکاندارانو حسابداري" : "تراز — حسابداری کاسب‌ها";
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) {
      description.content = locale === "en"
        ? "Invoices, balances, inventory, cheques, and reports for shopkeepers on any device."
        : locale === "ps-AF"
          ? "د دوکاندارانو لپاره رسیدونه، حسابونه، زېرمتون، چکونه او راپورونه."
          : "فاکتور، طلب و بدهی، انبار، چک و گزارش برای مغازه‌دارها؛ روی گوشی، تبلت و کامپیوتر.";
    }
    if (document.body) localizeNode(document.body, locale, textHistory.current, attributeHistory.current);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "characterData") localizeNode(mutation.target, locale, textHistory.current, attributeHistory.current);
        else if (mutation.type === "attributes") localizeNode(mutation.target, locale, textHistory.current, attributeHistory.current);
        else mutation.addedNodes.forEach((node) => localizeNode(node, locale, textHistory.current, attributeHistory.current));
      });
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-label", "placeholder", "title", "alt"],
    });
    return () => observer.disconnect();
  }, [locale]);

  return null;
}
