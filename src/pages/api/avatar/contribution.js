import { getAvatarSvg } from "@/utils/avatar";

export const GET = ({ request }) => {
    const name = new URL(request.url).searchParams.get("name")?.trim();
    if (!name || name.length > 128) {
        return new Response("Invalid avatar name", { status: 400 });
    }

    return new Response(getAvatarSvg({ name }), {
        headers: {
            "Cache-Control": "public, max-age=86400",
            "Content-Type": "image/svg+xml; charset=utf-8",
        },
    });
};

export const prerender = false;
