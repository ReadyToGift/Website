import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { auth } from "@/auth.js";

const metadata = oauthProviderAuthServerMetadata(auth);
export const GET = ({ request }) => metadata(request);
export const prerender = false;
