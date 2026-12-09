export const getVersionedAvatarPath = (user, { png = false } = {}) => {
    const version = new Date(user.updatedAt ?? 0).getTime() || 0;
    const filename = encodeURIComponent(user.id) + (png ? ".png" : "");
    return `/api/avatar/${filename}?v=${version}`;
};
