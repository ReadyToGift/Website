import { oauthProvider } from "@better-auth/oauth-provider";
import { passkey } from "@better-auth/passkey";
import {
    checkout,
    polar,
    portal,
    usage,
    webhooks,
} from "@polar-sh/better-auth";
import { createPolarCore } from "@polar-sh/sdk/2026-10";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { jwt, magicLink, twoFactor } from "better-auth/plugins";
import { and, eq, gt } from "drizzle-orm";
import * as schema from "@/auth-schema";
import { db } from "@/db";
import { deleteCache, getCache, setCache } from "@/server/cache";
import { waitUntil } from "@/server/platform";
import {
    recordWeddingPayment,
    recordWeddingRefund,
} from "@/server/weddingPayments";
import { getVersionedAvatarPath } from "@/utils/avatar-url";
import { sendEmail } from "@/utils/email/index";

import {
    MAX_AVATAR_BYTES,
    MAX_TEXT_LENGTHS,
    sanitizeText,
    validateImageDataUrl,
} from "@/utils/validation";

export const createAuth = ({
    domain,
    trustedProxyHeaders,
    enableBilling,
    betterAuthSecret,
    polarAccessToken,
    polarProProductId,
    polarWeddingProductId,
    polarWebhookSecret,
    isOAuthAdmin = () => false,
}) => {
    if (!betterAuthSecret) throw new Error("Missing BETTER_AUTH_SECRET");

    const hostname = domain?.trim();
    const baseURL = hostname
        ? {
              allowedHosts: [...new Set([hostname, "localhost:*", "[::1]:*"])],
              protocol: "auto",
          }
        : undefined;

    const sanitizeUserData = async (user) => {
        const data = { ...user };
        if (data.name !== undefined) {
            data.name = sanitizeText(data.name, MAX_TEXT_LENGTHS.name);
            if (!data.name)
                throw new APIError("BAD_REQUEST", {
                    message: "Invalid name",
                });
        }
        if (data.image !== undefined && data.image !== null) {
            const validation = await validateImageDataUrl(
                data.image,
                MAX_AVATAR_BYTES,
            );
            if (!validation.ok)
                throw new APIError("BAD_REQUEST", {
                    message: validation.message,
                });
        }
        return data;
    };

    const plugins = [
        twoFactor(),
        magicLink({
            sendMagicLink: async ({ email, url }) => {
                const body = `You requested a magic link.<br/>
                    Click the link below to sign in.<br/><br/>
                    <a href="${url}">${url}</a>`;
                const footer = `If you didn't request this, you can ignore this email.`;
                return sendEmail({
                    to: email,
                    name: email,
                    subject: "Sign in link",
                    preview: "You requested a sign in link",
                    body,
                    footer,
                    contactSupportDefaultSubject: `Sign in link - ${new Date().toLocaleString("en-GB")}`,
                });
            },
        }),
        passkey({
            registration: {
                requireSession: true,
            },
        }),
        jwt({ disableSettingJwtHeader: true }),
        oauthProvider({
            loginPage: "/dash/login",
            consentPage: "/dash/consent",
            customUserInfoClaims: ({ user, scopes, jwt, requestedClaims }) => {
                if (
                    !scopes.includes("profile") &&
                    !requestedClaims.includes("picture")
                ) {
                    return {};
                }

                const picture = new URL(
                    getVersionedAvatarPath(user, { png: true }),
                    jwt.iss,
                );
                return { picture: picture.href };
            },
            clientPrivileges: ({ action, user }) =>
                action !== "configure-client-credentials-scopes" &&
                isOAuthAdmin(user),
        }),
    ];

    if (enableBilling) {
        const polarClient = createPolarCore({
            accessToken: polarAccessToken,
        });
        plugins.push(
            polar({
                client: polarClient,
                createCustomerOnSignUp: true,
                use: [
                    checkout({
                        products: [
                            {
                                productId: polarProProductId,
                                slug: "pro",
                            },
                        ],
                        successUrl: "/dash/settings/billing?status=success",
                        authenticatedUsersOnly: true,
                    }),
                    portal(),
                    usage(),
                    ...(polarWebhookSecret
                        ? [
                              webhooks({
                                  secret: polarWebhookSecret,
                                  onOrderPaid: (event) =>
                                      recordWeddingPayment(
                                          event,
                                          polarWeddingProductId,
                                      ),
                                  onOrderRefunded: (event) =>
                                      recordWeddingRefund(
                                          event,
                                          polarWeddingProductId,
                                      ),
                              }),
                          ]
                        : []),
                ],
            }),
        );
    }

    return betterAuth({
        appName: "ReadyTo.Gift",
        secret: betterAuthSecret,
        disabledPaths: ["/token"],
        advanced: {
            ...(waitUntil && {
                backgroundTasks: {
                    handler: waitUntil,
                },
            }),
            trustedProxyHeaders,
        },
        baseURL,
        database: drizzleAdapter(db, {
            provider: "sqlite",
            schema,
        }),
        databaseHooks: {
            user: {
                create: {
                    before: async (user) => ({
                        data: await sanitizeUserData(user),
                    }),
                },
                update: {
                    before: async (user) => ({
                        data: await sanitizeUserData(user),
                    }),
                },
            },
        },
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: true,
            sendResetPassword: async ({ user, url }) => {
                const body = `You recently requested a password reset.<br/>
                    Click the link below to reset your password.<br/><br/>
                    <a href="${url}">${url}</a>`;
                const footer = `If you didn't request this, you can ignore this email.`;
                return sendEmail({
                    to: user.email,
                    name: user.name,
                    subject: "Reset Password",
                    preview:
                        "You recently requested a password reset. Click the link below to reset your password",
                    body,
                    footer,
                    contactSupportDefaultSubject: `Password Reset Support Request - ${new Date().toLocaleString("en-GB")}`,
                });
            },
        },
        emailVerification: {
            autoSignInAfterVerification: true,
            sendOnSignIn: true,
            sendOnSignUp: true,
            sendVerificationEmail: async ({ user, url }) => {
                const callbackURL = new URL(url).searchParams.get(
                    "callbackURL",
                );
                const isEmailChange = callbackURL?.includes(
                    "emailChange=pending",
                );
                const body = isEmailChange
                    ? `Your email address change is almost complete.<br/>
                        Click the link below to verify your new email address.<br/><br/>
                        <a href="${url}">${url}</a>`
                    : `You recently requested email verification.<br/>
                        Click the link below to verify your email address.<br/><br/>
                        <a href="${url}">${url}</a>`;
                return sendEmail({
                    to: user.email,
                    name: user.name,
                    subject: isEmailChange
                        ? "Confirm your new email address"
                        : "Verify your email address",
                    preview: isEmailChange
                        ? "Confirm your new ReadyTo.Gift email address"
                        : "Verify your ReadyTo.Gift email address",
                    body,
                    footer: isEmailChange
                        ? "If you did not request an email address change, you can ignore this email."
                        : "If you did not request this, you can ignore this email.",
                });
            },
        },
        plugins,
        user: {
            changeEmail: {
                enabled: true,
                sendChangeEmailConfirmation: async ({
                    user,
                    newEmail,
                    url,
                }) => {
                    const body = `A request was made to change your ReadyTo.Gift email address from ${user.email} to ${newEmail}.<br/>
                        Confirm this change by clicking the link below.<br/><br/>
                        <a href="${url}">${url}</a>`;
                    return sendEmail({
                        to: user.email,
                        name: user.name,
                        subject: "Confirm your email address change",
                        preview:
                            "Confirm your ReadyTo.Gift email address change",
                        body,
                        footer: "If you did not request this, you can ignore this email.",
                    });
                },
            },
            additionalFields: {
                darkMode: {
                    type: "boolean",
                    defaultValue: false,
                },
                showTotalPrice: {
                    type: "boolean",
                    defaultValue: false,
                },
                savedLists: {
                    type: "string[]",
                    defaultValue: [],
                },
                listSorting: {
                    type: "json",
                    defaultValue: {
                        type: { name: "Last updated", value: "updatedAt" },
                        order: "asc",
                    },
                },
                history: {
                    type: "json",
                    defaultValue: [],
                },
                hidePWAInstallPrompt: {
                    type: "boolean",
                    defaultValue: false,
                },
            },
        },
        session: {
            storeSessionInDatabase: true,
            expiresIn: 60 * 60 * 24 * 30, // 30 days
            updateAge: 60 * 60 * 24, // 1 day
        },
        verification: {
            storeInDatabase: true,
        },
        secondaryStorage: {
            get: async (key) => await getCache(`auth:${key}`),
            set: async (key, value, ttl) =>
                // Better Auth supplies TTLs in seconds; setCache uses ms.
                await setCache(`auth:${key}`, value, ttl * 1000),
            delete: async (key) => await deleteCache(`auth:${key}`),
        },
    });
};
