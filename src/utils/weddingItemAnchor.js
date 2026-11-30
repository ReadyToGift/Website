export const reloadAtWeddingAnchor = (itemId) => {
    const url = new URL(window.location.href);
    url.hash = itemId ? `item-${itemId}` : "registry";
    window.history.replaceState(window.history.state, "", url);
    window.location.reload();
};
