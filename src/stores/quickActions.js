import { atom } from "nanostores";

export const quickAction = atom(null);
export const selectedListType = atom("standard");

export const requestQuickAction = (type) => {
    quickAction.set({ type });
};
