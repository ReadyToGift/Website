import getBestImage from "./_modules/get-best-image.js";
export const prerender = false;

import {
    AUTOFILL_FIRECRAWL_API_KEY,
    AUTOFILL_FREE_ALLOWANCE,
    AUTOFILL_HTTP_PROXIES,
    AUTOFILL_ORDER,
    AUTOFILL_PROXY_ATTEMPTS,
    AUTOFILL_PROXY_COUNTRY_PREFIX,
    AUTOFILL_PROXY_HOST,
    AUTOFILL_PROXY_PASSWORD,
    AUTOFILL_PROXY_USERNAME,
    AUTOFILL_USE_LOCAL_FETCH,
    ENABLE_BILLING,
    POLAR_ACCESS_TOKEN,
} from "astro:env/server";
import { createPolar } from "@polar-sh/sdk/2026-10";
import { countries } from "country-data-list";
import { eq } from "drizzle-orm";
import { HttpsProxyAgent } from "https-proxy-agent";
import { TidyURL } from "tidy-url";
import { requireAuth } from "@/auth";
import { db } from "@/db";
import { lists } from "@/schema";
import { getUserAutofillMeter, getUserLimits } from "@/server/billing.js";
import { enforceRateLimit } from "@/server/rate-limit";
import getSite from "./_modules/get-site.js";
import {
    getFirecrawlPreview,
    getLinkPreview,
} from "./_modules/link-preview-js.js";

let polar;

if (POLAR_ACCESS_TOKEN) {
    polar = createPolar({
        accessToken: POLAR_ACCESS_TOKEN,
    });
}

const bandwidthCostPerGB = {
    currency: "usd",
    amount: 8,
};

const getCountryFromCurrency = (currency) =>
    countries.all.find((country) =>
        country.currencies?.includes(currency?.toUpperCase()),
    )?.alpha2 || "GB";

const formatTitle = (data, site) => {
    let { title, description } = data;

    if (!title) title = description;

    if (title) {
        if (site === "amazon") {
            title = title
                .replace(/^Amazon\.[^:]+:\s*/, "")
                .replace(
                    "Free delivery and returns on all eligible orders. Shop ",
                    "",
                )
                .replace(/\s*:\s*.*$/, "");
        }
    }

    return title ? title.slice(0, 128).trim() : "";
};

const getRequestMethods = ({ country }) => {
    const requestMethods = [];

    const autofillOrder = AUTOFILL_ORDER ? AUTOFILL_ORDER.split(",") : [];

    autofillOrder.forEach((method) => {
        switch (method) {
            case "firecrawl":
                if (AUTOFILL_FIRECRAWL_API_KEY) {
                    requestMethods.push({
                        type: "firecrawl",
                        name: "Firecrawl",
                        country: country,
                    });
                } else {
                    console.log("Firecrawl not set up");
                }
                break;
            case "local":
                if (AUTOFILL_USE_LOCAL_FETCH) {
                    requestMethods.push({ type: "local", name: "Local Fetch" });
                } else {
                    console.log("Local fetch not set up");
                }
                break;
            case "proxy":
                if (AUTOFILL_HTTP_PROXIES) {
                    const proxies = AUTOFILL_HTTP_PROXIES
                        ? AUTOFILL_HTTP_PROXIES.split(",")
                        : [];

                    for (const [index, proxy] of proxies.entries()) {
                        requestMethods.push({
                            type: "proxy",
                            name: `Proxy ${index + 1}`,
                            proxy,
                        });
                    }

                    let proxyUsername = AUTOFILL_PROXY_USERNAME;
                    const proxyCountryPrefix = AUTOFILL_PROXY_COUNTRY_PREFIX;
                    const proxyPassword = AUTOFILL_PROXY_PASSWORD;
                    const proxyHost = AUTOFILL_PROXY_HOST;
                    const proxyAttempts =
                        parseInt(AUTOFILL_PROXY_ATTEMPTS, 10) || 0;

                    if (
                        proxyUsername &&
                        proxyPassword &&
                        proxyHost &&
                        proxyAttempts &&
                        proxyAttempts > 0
                    ) {
                        if (proxyUsername?.includes("{country}")) {
                            if (country) {
                                proxyUsername = proxyUsername.replace(
                                    "{country}",
                                    proxyCountryPrefix + country.toLowerCase(),
                                );
                            } else {
                                proxyUsername = proxyUsername.replace(
                                    "{country}",
                                    "",
                                );
                            }
                        }

                        for (let i = 0; i < proxyAttempts; i++) {
                            const authPart =
                                proxyUsername && proxyPassword
                                    ? `${proxyUsername}:${proxyPassword}@`
                                    : "";
                            const proxyUrl = `http://${authPart}${proxyHost}`;

                            requestMethods.push({
                                type: "proxy",
                                name: `Rotating Proxy ${i + 1}`,
                                proxy: proxyUrl,
                            });
                        }
                    }
                } else {
                    console.log("No proxies set up");
                }
                break;
        }
    });

    return requestMethods;
};

const getPreview = async ({
    url,
    requestMethods,
    site,
    itemID,
    userID,
    updateStatus,
}) => {
    console.log(`Total request methods to try: ${requestMethods.length}`);
    const externalCustomerId = userID;

    let totalBandwidth = 0;

    for (const [index, method] of requestMethods.entries()) {
        console.log(`Trying request method: ${method.name}`);

        await updateStatus({
            status: "processing",
            attempt: index + 1,
            attemptStatus: "starting",
            totalAttempts: requestMethods.length,
        });

        const fetchOptions = {
            followRedirects: "follow",
            headers: {
                "user-agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3",
            },
            timeout: 15000,
            agent:
                method.type === "proxy"
                    ? new HttpsProxyAgent(method.proxy)
                    : null,
        };

        try {
            let data;
            if (method.type === "firecrawl") {
                data = await getFirecrawlPreview({
                    url,
                    country: method.country,
                });
            } else {
                data = await getLinkPreview({ url }, fetchOptions);
            }

            await updateStatus({
                attemptStatus: "processing",
            });

            totalBandwidth += parseInt(data.size) || 0;

            console.log(`Request method succeeded: ${method.name}`);

            if (
                site === "amazon" &&
                data.images &&
                data.images.find((img) => img.src.includes("/captcha/"))
            ) {
                throw new Error(
                    "Amazon is blocking access to the page with a CAPTCHA, please try again later.",
                );
            }

            if (data?.images?.length) {
                await updateStatus({
                    attemptStatus: "finding-best-image",
                });
                const bestImageResult = await getBestImage({
                    images: data.images,
                    site,
                    fetchOptions,
                });

                totalBandwidth += bestImageResult.fetchedSize || 0;

                if (bestImageResult.image) {
                    const bestImage = bestImageResult.image;
                    console.log(
                        "Best image found:",
                        JSON.stringify(bestImage.image, null, 2),
                    );

                    data.bestImage = {
                        src: bestImage.image.src,
                        width: bestImage.width,
                        height: bestImage.height,
                    };
                } else {
                    console.log("No suitable image found.");
                }
            }

            await updateStatus({
                attempt: index + 1,
                attemptStatus: "completed",
            });

            if (polar) {
                const bandwidthGB = totalBandwidth / (1024 * 1024 * 1024);
                const costInCents = parseFloat(
                    (bandwidthGB * bandwidthCostPerGB.amount).toFixed(12),
                );
                try {
                    await polar.events.ingest({
                        events: [
                            {
                                name: "autofill",
                                external_customer_id: externalCustomerId,
                                metadata: {
                                    itemID,
                                    imageFound: data.images ? true : false,
                                    totalBandwidth,
                                    _cost: {
                                        amount: costInCents,
                                        currency: bandwidthCostPerGB.currency,
                                    },
                                },
                            },
                        ],
                    });
                } catch (err) {
                    console.error(
                        `Polar event ingestion failed: ${err.message}`,
                    );
                }
            }

            return data;
        } catch (err) {
            await updateStatus({
                attemptStatus: "failed",
            });
            console.error(
                `Request method failed: ${method.name} - ${err.message}`,
            );
            // try next method
        }
    }

    await updateStatus({
        status: "failed",
    });

    throw new Error("All request methods failed, it may be blocked.");
};

export const POST = async (context) => {
    try {
        const { unauthorizedResponse, user } = requireAuth(context);

        if (unauthorizedResponse) return unauthorizedResponse;

        const limited = await enforceRateLimit(context, "autofill");
        if (limited) return limited;

        try {
            const autofillStartTime = new Date();
            const { url, currency, itemID, listId } =
                await context.request.json();

            const userID = user.id;
            if (!url) {
                return new Response(
                    JSON.stringify({
                        message: "No URL provided",
                    }),
                    {
                        status: 400,
                        headers: {
                            "Content-Type": "application/json",
                        },
                    },
                );
            }

            if (!itemID) {
                return new Response(
                    JSON.stringify({
                        message: "No item ID provided",
                    }),
                    {
                        status: 400,
                        headers: {
                            "Content-Type": "application/json",
                        },
                    },
                );
            }

            const [{ limits, isPro }, list] = await Promise.all([
                getUserLimits({ user }),
                listId
                    ? db
                          .select({ author: lists.author, type: lists.type })
                          .from(lists)
                          .where(eq(lists.id, listId))
                          .get()
                    : Promise.resolve(null),
            ]);
            const isCommunityItem = !list || list.author !== userID;
            const weddingList = !isCommunityItem && list.type === "wedding";
            let autofillEnabled =
                weddingList ||
                (isCommunityItem ? isPro && limits.autofill : limits.autofill);

            let consumedUnits = 0;

            if (ENABLE_BILLING && !autofillEnabled && !isCommunityItem) {
                const autofillMeter = await getUserAutofillMeter({
                    externalCustomerId: user.id,
                });
                consumedUnits = autofillMeter?.consumed_units ?? 0;

                if (
                    consumedUnits < AUTOFILL_FREE_ALLOWANCE &&
                    AUTOFILL_FREE_ALLOWANCE > 0
                ) {
                    autofillEnabled = true;
                }
            }

            if (!autofillEnabled) {
                return new Response(
                    JSON.stringify({
                        message:
                            "Autofill feature is not enabled for this user",
                    }),
                    {
                        status: 403,
                        headers: {
                            "Content-Type": "application/json",
                        },
                    },
                );
            }

            const country = getCountryFromCurrency(currency);

            const site = getSite(url);

            const requestMethods = getRequestMethods({ country });

            // https://www.koyeb.com/tutorials/using-astro-and-server-sent-events-sse-to-build-realtime-in-app-notifications#create-a-server-sent-events-api-in-astro
            const stream = new ReadableStream({
                async start(controller) {
                    const encoder = new TextEncoder();
                    const updateStatus = (data) => {
                        controller.enqueue(
                            encoder.encode(
                                `data: ${JSON.stringify({
                                    timestamp: new Date().toISOString(),
                                    ...data,
                                })}\n\n`,
                            ),
                        );
                    };

                    updateStatus({
                        message: "Autofill started",
                        status: "processing",
                        attempt: 0,
                        totalAttempts: requestMethods.length,
                    });

                    try {
                        const data = await getPreview({
                            url,
                            requestMethods,
                            site,
                            itemID,
                            userID,
                            updateStatus,
                        });

                        const autofillData = {
                            title: formatTitle(data, site),
                            url: data.url ? TidyURL.clean(data.url).url : "",
                            image: "",
                            bestImage: data.bestImage || null,
                            imageID: data.imageID,
                            imageSize: data.imageSize,
                            images: data.images,
                            price: data.price,
                        };

                        const newConsumedUnits = consumedUnits + 1;

                        updateStatus({
                            message: "Autofill completed",
                            status: "completed",
                            executionTime:
                                new Date().getTime() -
                                autofillStartTime.getTime(),
                            outputData: autofillData,
                            newConsumedUnits,
                        });

                        controller.close();
                    } catch (err) {
                        console.error(
                            "Autofill stream error:",
                            err && err.message ? err.message : err,
                        );

                        // Ensure the client receives a final failed event instead of hanging
                        updateStatus({
                            message:
                                err && err.message
                                    ? err.message
                                    : "Autofill failed",
                            status: "failed",
                        });

                        try {
                            controller.close();
                        } catch {
                            // ignore
                        }
                    }
                },
            });

            return new Response(stream, {
                headers: {
                    Connection: "keep-alive",
                    "Content-Type": "text/event-stream; charset=utf-8",
                    "Cache-Control": "no-cache, no-transform",
                    "Content-Encoding": "none",
                },
            });
        } catch (err) {
            console.error(err.message);

            return new Response(
                JSON.stringify({
                    message: err.message,
                }),
                {
                    status: 500,
                    headers: {
                        "Content-Type": "application/json",
                    },
                },
            );
        }
    } catch (err) {
        console.error(err.message);

        return new Response(
            JSON.stringify({
                message: err.message,
            }),
            {
                status: 500,
                headers: {
                    "Content-Type": "application/json",
                },
            },
        );
    }
};
