export const WEDDING_FONT_OPTIONS = [
    {
        title: "Lora",
        value: "Lora",
        family: '"Lora Variable", Georgia, serif',
    },
    {
        title: "Libertinus Serif Display",
        value: "Libertinus Serif Display",
        family: '"Libertinus Serif Display", Georgia, serif',
    },
    {
        title: "Luxurious Script",
        value: "Luxurious Script",
        family: '"Luxurious Script", cursive',
    },
];

export const DEFAULT_WEDDING_PRIMARY_FONT = "Lora";
export const DEFAULT_WEDDING_SECONDARY_FONT = "Libertinus Serif Display";

export const normalizeWeddingFont = (
    value,
    fallback = DEFAULT_WEDDING_PRIMARY_FONT,
) =>
    WEDDING_FONT_OPTIONS.some((option) => option.value === value)
        ? value
        : fallback;

export const weddingFontFamily = (value) =>
    WEDDING_FONT_OPTIONS.find((option) => option.value === value)?.family ||
    WEDDING_FONT_OPTIONS[0].family;
