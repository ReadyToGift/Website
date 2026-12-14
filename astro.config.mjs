// @ts-check
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vue from "@astrojs/vue";
import { defineConfig, envField } from "astro/config";
import vuetifyPlugin from "vite-plugin-vuetify";

const vuetifyPlugins = vuetifyPlugin({ autoImport: true, styles: "sass" }).map(
    (plugin) =>
        plugin.name === "vuetify:import"
            ? { ...plugin, enforce: "post" }
            : plugin,
);

import cloudflare from "@astrojs/cloudflare";
import node from "@astrojs/node";
import sentry from "@sentry/astro";

const isCloudflare =
    process.env.CLOUDFLARE === "true" ||
    process.env.CF_PAGES === "true" ||
    !!process.env.CF_PAGES_COMMIT_SHA;

const domain = process.env.DOMAIN || "readyto.gift";
let allowedDomains;
if (domain === "readyto.gift") {
    allowedDomains = ["readyto.gift", "*.readyto.gift"];
} else {
    allowedDomains = (process.env.ALLOWED_DOMAINS || "")
        .split(",")
        .map((hostname) => hostname.trim())
        .filter(Boolean);
}

const buildCommit =
    process.env.CF_PAGES_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_SHA ||
    (() => {
        try {
            return execFileSync("git", ["rev-parse", "HEAD"], {
                encoding: "utf8",
                stdio: ["ignore", "pipe", "ignore"],
            }).trim();
        } catch {
            return "unknown";
        }
    })();
const buildDate = new Date().toISOString();

const r2ImageHost = process.env.CLOUDFLARE_R2_ENDPOINT
    ? new URL(process.env.CLOUDFLARE_R2_ENDPOINT).hostname
    : null;
const imageHosts = [
    r2ImageHost,
    "localhost",
    "127.0.0.1",
    new URL(`https://${domain}`).hostname,
].filter(Boolean);
const port = process.env.PORT || 4321;

// https://astro.build/config
export default defineConfig({
    site: `https://${domain}`,
    image: {
        domains: imageHosts,
    },
    adapter: isCloudflare
        ? cloudflare({
              sessionKVBindingName: "SESSION",
              imageService: "custom", // sharp
          })
        : node({
              mode: "standalone",
          }),

    devToolbar: {
        enabled: false,
    },

    server: {
        port: Number(port),
    },

    security: allowedDomains.length
        ? {
              allowedDomains: allowedDomains.map((hostname) => ({
                  hostname,
                  protocol: "https",
              })),
          }
        : undefined,

    env: {
        schema: {
            CLOUDFLARE: envField.boolean({
                context: "server",
                access: "secret",
                default: isCloudflare,
            }),
            DOMAIN: envField.string({
                context: "server",
                access: "secret",
                default: domain,
            }),
            OAUTH_ADMIN_EMAILS: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            TRUSTED_PROXY_HEADERS: envField.boolean({
                context: "server",
                access: "secret",
                default: false,
            }),
            UMAMI_URL: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            UMAMI_ID: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            UMAMI_DOMAINS: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            SENTRY_DSN: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            ALLOWED_DOMAINS: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            FREE_TIER_PUBLIC_LIST_LIMIT: envField.number({
                context: "server",
                access: "secret",
                default: -1,
            }),
            FREE_TIER_PRIVATE_LIST_LIMIT: envField.number({
                context: "server",
                access: "secret",
                default: -1,
            }),
            FREE_TIER_ITEMS_PER_LIST: envField.number({
                context: "server",
                access: "secret",
                default: -1,
            }),
            WEDDING_MAX_SECTIONS: envField.number({
                context: "server",
                access: "secret",
                default: 12,
            }),
            FREE_TIER_ENABLE_AUTOFILL: envField.boolean({
                context: "server",
                access: "secret",
                default: true,
            }),
            AUTOFILL_FREE_ALLOWANCE: envField.number({
                context: "server",
                access: "secret",
                default: 0,
            }),
            ENABLE_BILLING: envField.boolean({
                context: "server",
                access: "secret",
                default: false,
            }),
            QUACKBACK_URL: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            QUACKBACK_SECRET: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),

            BETTER_AUTH_SECRET: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            POLAR_ACCESS_TOKEN: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            POLAR_AUTOFILL_METER_ID: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            POLAR_PRO_PRODUCT_ID: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            POLAR_WEDDING_PRODUCT_ID: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            POLAR_WEBHOOK_SECRET: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),

            AUTOFILL_USE_LOCAL_FETCH: envField.boolean({
                context: "server",
                access: "secret",
                default: false,
            }),
            AUTOFILL_ORDER: envField.string({
                context: "server",
                access: "secret",
                default: "local,firecrawl,proxy",
            }),
            AUTOFILL_FIRECRAWL_API_KEY: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_HTTP_PROXIES: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_PROXY_USERNAME: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_PROXY_COUNTRY_PREFIX: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_PROXY_PASSWORD: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_PROXY_HOST: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            AUTOFILL_PROXY_ATTEMPTS: envField.number({
                context: "server",
                access: "secret",
                default: 3,
            }),
            BUILD_COMMIT: envField.string({
                context: "client",
                access: "public",
                default: buildCommit,
            }),
            BUILD_DATE: envField.string({
                context: "client",
                access: "public",
                default: buildDate,
            }),

            CLOUDFLARE_R2_ENDPOINT: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            PLUNK_BASE_URL: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            PLUNK_SECRET_KEY: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),
            PLUNK_SENDING_EMAIL: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),

            REDIS_HOST: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),

            REDIS_PORT: envField.number({
                context: "server",
                access: "secret",
                default: 6379,
            }),
        },
    },

    integrations: [
        vue({
            appEntrypoint: "/src/pages/_app",
        }),
        sentry({
            telemetry: false,
            sourcemaps: {
                disable: !process.env.SENTRY_AUTH_TOKEN,
            },
        }),
    ],

    vite: {
        plugins: [...vuetifyPlugins],
        server: {
            allowedHosts: [...new Set([domain, ...allowedDomains])],
        },
        optimizeDeps: {
            exclude: ["vuetify", "vite-plugin-vuetify"],
        },
        resolve: {
            alias: isCloudflare
                ? {}
                : {
                      "@/server/platform": fileURLToPath(
                          new URL(
                              "./src/server/platform.node.js",
                              import.meta.url,
                          ),
                      ),
                  },
            noExternal: [/^vuetify/, /^vite-plugin-vuetify/],
        },
        ssr: {
            noExternal: ["vuetify", "vite-plugin-vuetify"],
        },
        build: {},
    },

    // Cloudflare needs a Worker entrypoint for the server-rendered API routes
    // and the KV/D1/R2 bindings declared in wrangler.jsonc.
    output: "server",
});
