import { oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider";
import { auth } from "@/auth.js";

const metadata = oauthProviderOpenIdConfigMetadata(auth);
export const GET = ({ request }) => metadata(request);
export const prerender = false;
