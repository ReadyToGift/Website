import { cache } from "@/server/platform";

const fallbackCache = new Map();
const isAuthCacheKey = (key) => key.startsWith("auth:");

const logCacheError = (operation, key, error) => {
    if (isAuthCacheKey(key)) {
        // Storage errors can include the key and the cached payload.
        console.error(`Error ${operation} auth cache`);
        return;
    }
    console.error(`Error ${operation} cache:`, error);
};

export const setCache = async (key, value, ttl) => {
    try {
        const exp = Date.now() + ttl;
        const serialized = JSON.stringify({ data: value, ttl, exp });
        if (cache) {
            await cache.put(key, serialized, {
                expirationTtl: Math.ceil(ttl / 1000),
            });
        } else {
            fallbackCache.set(key, serialized);
        }
        if (!isAuthCacheKey(key)) console.log(`Set ${key} in cache`);
    } catch (err) {
        logCacheError("setting", key, err);
    }
};

export const getCache = async (key) => {
    try {
        let value;
        if (cache) {
            value = await cache.get(key);
        } else {
            value = fallbackCache.get(key);
        }

        if (value) {
            value = JSON.parse(value);

            if (value.exp <= Date.now()) {
                value = null;
                if (!isAuthCacheKey(key)) console.log(`${key} expired`);
                if (fallbackCache.has(key)) fallbackCache.delete(key);
            } else {
                if (!isAuthCacheKey(key)) console.log(`Got ${key} from cache`);
                return value.data;
            }
        }
    } catch (err) {
        logCacheError("getting", key, err);
        return null;
    }
};

export const deleteCache = async (key) => {
    try {
        if (cache) {
            await cache.delete(key);
        } else {
            fallbackCache.delete(key);
        }
    } catch (err) {
        logCacheError("deleting", key, err);
    }
};
