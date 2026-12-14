// Modifed from https://github.com/OP-Engineering/link-preview-js

import { AUTOFILL_FIRECRAWL_API_KEY } from "astro:env/server";
import AbortController from "abort-controller";
import * as cheerio from "cheerio";
import { countries, currencies, currencySymbolMap } from "country-data-list";
import fetch from "cross-fetch";
import { Firecrawl } from "firecrawl";
import urlObj from "url";
import { CONSTANTS } from "./constants.js";
import getSite from "./get-site.js";

let firecrawl;
if (AUTOFILL_FIRECRAWL_API_KEY) {
    firecrawl = new Firecrawl({ apiKey: AUTOFILL_FIRECRAWL_API_KEY });
}

const currencyCodes = new Set(currencies.all.map(({ code }) => code));

function normalizeCurrency(value, countryCode) {
    if (typeof value !== "string" || !value.trim()) return null;

    const currency = value.trim();
    const currencyCode = currency.toUpperCase();
    if (currencyCodes.has(currencyCode)) return currencyCode;

    const country = countries.all.find(
        (entry) =>
            entry.alpha2 === countryCode?.toUpperCase() ||
            entry.alpha3 === countryCode?.toUpperCase(),
    );
    const matchingSymbols = currencySymbolMap.filter(
        (entry) => entry.symbol && currency.includes(entry.symbol),
    );
    const countryCurrency = country?.currencies?.find((code) =>
        matchingSymbols.some((entry) => entry.code === code),
    );

    if (countryCurrency) return countryCurrency;
    const uniqueCodes = [...new Set(matchingSymbols.map(({ code }) => code))];
    if (uniqueCodes.length === 1) return uniqueCodes[0];

    return null;
}

function getCountryCode(doc, url) {
    const locale =
        doc("html").attr("lang") ||
        metaTagContent(doc, "og:locale", "property") ||
        metaTagContent(doc, "og:locale", "name");
    const localeCountry = locale?.match(/[-_]([a-z]{2})$/i)?.[1];
    if (localeCountry) return localeCountry.toUpperCase();

    try {
        const suffix = new URL(url).hostname.split(".").at(-1).toUpperCase();
        if (suffix === "UK") return "GB";
        if (countries.all.some((country) => country.alpha2 === suffix)) {
            return suffix;
        }
    } catch {
        // Leave ambiguous symbols unresolved when country context is unavailable.
    }

    return null;
}

function throwOnLoopback(address) {
    if (CONSTANTS.REGEX_LOOPBACK.test(address)) {
        throw new Error("SSRF request detected, trying to query host");
    }
}

function metaTag(doc, type, attr) {
    const nodes = doc(`meta[${attr}='${type}']`);
    return nodes?.length ? nodes : null;
}

function metaTagContent(doc, type, attr) {
    return doc(`meta[${attr}='${type}']`).attr("content");
}

function getTitle(doc, url) {
    const site = getSite(url);
    let title =
        metaTagContent(doc, "og:title", "property") ||
        metaTagContent(doc, "og:title", "name");
    if (!title) {
        if (site === "amazon") {
            title = doc("span#productTitle").text();
        } else {
            title = doc("head > title").text();
        }
    }
    return title;
}

function getDescription(doc) {
    const description =
        metaTagContent(doc, "description", "name") ||
        metaTagContent(doc, "Description", "name") ||
        metaTagContent(doc, "og:description", "property");
    return description;
}

function getImages(doc, rootUrl, imagesPropertyType) {
    let images = [];
    let nodes = null;
    let src = "";
    let dic = [];
    const site = getSite(rootUrl);

    const imagePropertyType = imagesPropertyType ?? "og";
    nodes =
        metaTag(doc, `${imagePropertyType}:image`, "property") ||
        metaTag(doc, `${imagePropertyType}:image`, "name");

    if (nodes) {
        nodes.each((_, node) => {
            if (node.type === "tag") {
                src = node.attribs.content;
                if (src) {
                    src = urlObj.resolve(rootUrl, src);
                    images.push({
                        src,
                        location: "meta",
                    });
                }
            }
        });
    }

    // Fallback to other methods if no images found in meta tags
    if (images && images.length <= 0 && !imagesPropertyType) {
        src = doc("link[rel=image_src]").attr("href");
        if (src) {
            src = urlObj.resolve(rootUrl, src);
            images = [
                {
                    src,
                    location: "link",
                },
            ];
        } else {
            nodes = [];
            if (site === "amazon") {
                const ppd = doc("#ppd"); // Just use the main product details section

                if (ppd && ppd.length) {
                    nodes = ppd.find("img");
                }
            }
            if (!nodes || nodes.length === 0) {
                nodes = doc("img");
            }

            if (nodes?.length) {
                dic = {};
                images = [];
                nodes.each((_, node) => {
                    if (node.type === "tag") src = node.attribs.src;
                    if (src && !dic[src]) {
                        dic[src] = true;
                        images.push({
                            src: urlObj.resolve(rootUrl, src),
                            location: "img",
                        });
                    }
                });
            }
        }
    }

    return images;
}

function getPrice(doc, url) {
    const site = getSite(url);
    const countryCode = getCountryCode(doc, url);

    const metaTagPrice =
        metaTagContent(doc, "og:price:amount", "property") ||
        metaTagContent(doc, "product:price:amount", "property");
    const metaTagCurrency =
        metaTagContent(doc, "og:price:currency", "property") ||
        metaTagContent(doc, "product:price:currency", "property") ||
        metaTagContent(doc, "priceCurrency", "itemprop");
    if (metaTagPrice) {
        return {
            price: parseFloat(metaTagPrice),
            currency: normalizeCurrency(metaTagCurrency, countryCode),
        };
    }

    if (site === "amazon") {
        const currency = normalizeCurrency(
            doc("span.a-price-symbol").first().text(),
            countryCode,
        );
        const wholePriceText = doc("span.a-price-whole")
            .first()
            .contents()
            .first()
            .text();
        const fractionPriceText = doc("span.a-price-fraction")
            .first()
            .contents()
            .first()
            .text();

        const wholePrice = parseInt(wholePriceText, 10);
        const fractionPrice = parseFloat(`0.${fractionPriceText}`);

        const price = wholePrice + fractionPrice;

        return { currency, price };
    } else {
        let price = null;
        let currency = null;
        const pricePatterns = [
            ".pd__cost__retail-price",
            ".price",
            ".price-tag",
            '[class*="price"]',
            '[id*="price"]',
            '[class*="amount"]',
        ];

        pricePatterns.forEach((pattern) => {
            if (price) return;
            console.log(`Trying pattern: ${pattern}`);
            const elements = doc(pattern).toArray();
            console.log(`Found ${elements.length} elements`);
            elements.forEach((element) => {
                if (price) return;
                element = doc(element);
                if (element && element.length) {
                    const text = element.text();
                    if (!text.includes(" / month")) {
                        // Mostly for steam, but should be useful for others anyway
                        const priceMatch = text.match(
                            /(\d{1,3}(,\d{3})*(\.\d{2})?)/,
                        );
                        if (priceMatch) {
                            const extractedPrice = priceMatch[0].replace(
                                /,/g,
                                "",
                            );
                            price = parseFloat(extractedPrice);
                            const currencyMatch = text.match(/[^\d.,\s]+/);

                            if (currencyMatch) {
                                currency = normalizeCurrency(
                                    currencyMatch[0],
                                    countryCode,
                                );
                            }

                            console.log({ currency });
                        }
                    }
                }
            });
        });

        if (price) return { price, currency };
    }
}

function parseResponse(response, options) {
    try {
        // console.log("[link-preview-js] response", response);
        const doc = cheerio.load(response.data);

        return {
            url: response.url,
            title: getTitle(doc, response.url),
            description: getDescription(doc),
            images: getImages(doc, response.url, options.imagesPropertyType),
            price: getPrice(doc, response.url),
        };
    } catch (e) {
        throw new Error(
            `link-preview-js could not fetch link information ${e.toString()}`,
        );
    }
}

export async function getFirecrawlPreview({ url, country }) {
    const doc = await firecrawl.scrape(url, {
        onlyMainContent: true,
        formats: ["html"],
        location: {
            country: country,
        },
    });

    const metadata = doc.metadata ?? {};
    const html = doc.html ?? "";
    const responseUrl = metadata.ogUrl || doc.url || url;
    const hasValue = (value) =>
        value !== undefined &&
        value !== null &&
        (typeof value !== "string" || value.trim() !== "");

    const images = [];
    Object.keys(metadata)
        .filter((key) => key.toLowerCase().includes("image"))
        .forEach((key) => {
            const image = metadata[key];
            const imageUrls = Array.isArray(image) ? image : [image];
            imageUrls.filter(hasValue).forEach((imageUrl) => {
                images.push({
                    src: imageUrl,
                    location: "meta",
                });
            });
        });

    let htmlPreview = {};
    if (
        html &&
        (!hasValue(metadata.title) ||
            !hasValue(metadata.ogDescription) ||
            images.length === 0 ||
            !hasValue(metadata.price) ||
            !hasValue(metadata.priceCurrency))
    ) {
        try {
            htmlPreview = parseResponse({ url: responseUrl, data: html }, {});
        } catch {
            // Keep the Firecrawl metadata if the HTML fallback cannot be parsed.
        }
    }

    const parsedPrice = htmlPreview.price ?? {};
    const price = hasValue(metadata.price)
        ? metadata.price
        : parsedPrice.price;
    const currency = hasValue(metadata.priceCurrency)
        ? metadata.priceCurrency
        : parsedPrice.currency;

    return {
        url: responseUrl,
        title: hasValue(metadata.title) ? metadata.title : htmlPreview.title,
        description: hasValue(metadata.ogDescription)
            ? metadata.ogDescription
            : htmlPreview.description,
        images: images.length ? images : htmlPreview.images ?? [],
        price: {
            price,
            currency,
        },
        size: 0, // TODO: Include firecrawl credit usage in polar events
    };
}

/**
 * Parses the text, extracts the first link it finds and does a HTTP request
 * to fetch the website content, afterwards it tries to parse the internal HTML
 * and extract the information via meta tags
 * @param text string, text to be parsed
 * @param options ILinkPreviewOptions
 */
export async function getLinkPreview({ url }, fetchOptions) {
    if (!url || typeof url !== "string") {
        throw new Error("Invalid URL");
    }

    const detectedUrl = url
        .replace(/\n/g, " ")
        .split(" ")
        .find((token) => CONSTANTS.REGEX_VALID_URL.test(token));

    if (!detectedUrl) {
        throw new Error("Invalid URL");
    }

    if (
        fetchOptions?.followRedirects === "manual" &&
        !fetchOptions?.handleRedirects
    ) {
        throw new Error(
            "link-preview-js followRedirects is set to manual, but no handleRedirects function was provided",
        );
    }

    if (fetchOptions?.resolveDNSHost) {
        const resolvedUrl = await fetchOptions.resolveDNSHost(detectedUrl);

        throwOnLoopback(resolvedUrl);
    }

    const timeout = fetchOptions?.timeout ?? 3000; // 3 second timeout default
    const controller = new AbortController();
    const timeoutCounter = setTimeout(() => controller.abort(), timeout);

    const fetchUrl = fetchOptions?.proxyUrl
        ? fetchOptions.proxyUrl.concat(detectedUrl)
        : detectedUrl;

    // Seems like fetchOptions type definition is out of date
    // https://github.com/node-fetch/node-fetch/issues/741
    let response = await fetch(fetchUrl, fetchOptions).catch((e) => {
        if (e.name === "AbortError") {
            throw new Error("Request timeout");
        }

        clearTimeout(timeoutCounter);
        throw e;
    });

    if (
        response.status > 300 &&
        response.status < 309 &&
        fetchOptions.redirect === "manual" &&
        fetchOptions?.handleRedirects
    ) {
        const forwardedUrl = response.headers.get("location") || "";

        if (!fetchOptions.handleRedirects(fetchUrl, forwardedUrl)) {
            throw new Error("Could not handle redirect");
        }

        if (fetchOptions?.resolveDNSHost) {
            const resolvedUrl = await fetchOptions.resolveDNSHost(forwardedUrl);

            throwOnLoopback(resolvedUrl);
        }

        response = await fetch(forwardedUrl, fetchOptions);
    }

    clearTimeout(timeoutCounter);

    if (response.status >= 400) {
        throw new Error(
            `Failed to retrieve website content, status code: ${response.status}`,
        );
    }

    const headers = {};
    response.headers.forEach((header, key) => {
        headers[key] = header;
    });

    const normalizedResponse = {
        url: fetchOptions?.proxyUrl
            ? response.url.replace(fetchOptions.proxyUrl, "")
            : response.url,
        headers,
        data: await response.text(),
    };

    const parsedResponse = parseResponse(normalizedResponse, fetchOptions);

    if (
        !parsedResponse ||
        parsedResponse.title === "" ||
        (parsedResponse.images && parsedResponse.images.length === 0)
    ) {
        throw new Error("Could not extract link preview data");
    }

    return {
        ...parsedResponse,
        size: response.headers.get("content-length"),
    };
}

/**
 * Skip the library fetching the website for you, instead pass a response object
 * from whatever source you get and use the internal parsing of the HTML to return
 * the necessary information
 * @param response Preview Response
 * @param options IPreviewLinkOptions
 */
export async function getPreviewFromContent(response, options) {
    if (!response || typeof response !== "object") {
        throw new Error("Did not receive a valid response object");
    }

    if (!response.url) {
        throw new Error("Invalid URL");
    }

    return parseResponse(response, options);
}
