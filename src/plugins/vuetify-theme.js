const primary = "#405F91";

function mixWithPrimary(channel, weight) {
    const hex = primary.slice(1);
    return (
        "#" +
        [0, 2, 4]
            .map((offset) => {
                const base = Number.parseInt(hex.slice(offset, offset + 2), 16);
                return Math.round(base + (channel - base) * weight)
                    .toString(16)
                    .padStart(2, "0");
            })
            .join("")
    );
}

const primaryFixed = mixWithPrimary(255, 0.82);
const primaryFixedDim = mixWithPrimary(255, 0.64);
const lightAccent = mixWithPrimary(0, 0.12);
const primaryShade = mixWithPrimary(0, 0.22);
const onPrimaryFixed = mixWithPrimary(0, 0.6);
const lightBackground = mixWithPrimary(255, 0.75);
const lightForeground = "#34465F";
const lightRaisedSurface = mixWithPrimary(255, 0.87);
const lightDimSurface = mixWithPrimary(255, 0.67);
const darkBackground = "#202630";
const darkForeground = "#DFE5EF";

const sharedPrimaryColors = {
    primary,
    "on-primary": "#FFFFFF",
    "primary-darken-1": primaryShade,
    "primary-fixed": primaryFixed,
    "primary-fixed-dim": primaryFixedDim,
    "on-primary-fixed": onPrimaryFixed,
    "on-primary-fixed-variant": primaryShade,
};

const lightTheme = {
    dark: false,
    colors: {
        ...sharedPrimaryColors,
        "primary-accent": lightAccent,
        "on-primary-accent": "#FFFFFF",
        "surface-tint": primary,
        "primary-container": primaryFixedDim,
        "on-primary-container": lightForeground,
        secondary: "#565F71",
        "on-secondary": "#FFFFFF",
        "secondary-container": "#DAE2F9",
        "on-secondary-container": "#131C2B",
        tertiary: "#705575",
        "on-tertiary": "#FFFFFF",
        "tertiary-container": "#FAD8FD",
        "on-tertiary-container": "#28132E",
        error: "#AC1A1A",
        "on-error": "#FFFFFF",
        "error-container": "#FFDAD6",
        "on-error-container": "#410002",
        background: lightBackground,
        "on-background": lightForeground,
        surface: lightBackground,
        "on-surface": lightForeground,
        "on-surface-container-low": lightForeground,
        "on-surface-container": lightForeground,
        "on-surface-container-high": lightForeground,
        "surface-variant": mixWithPrimary(255, 0.7),
        "on-surface-variant": "#3A506D",
        outline: "#596E89",
        "outline-variant": mixWithPrimary(255, 0.56),
        shadow: "#000000",
        scrim: "#000000",
        "inverse-surface": darkBackground,
        "inverse-on-surface": darkForeground,
        "inverse-primary": primaryFixedDim,
        "secondary-fixed": "#DAE2F9",
        "on-secondary-fixed": "#131C2B",
        "secondary-fixed-dim": "#BEC6DC",
        "on-secondary-fixed-variant": "#3E4759",
        "tertiary-fixed": "#FAD8FD",
        "on-tertiary-fixed": "#28132E",
        "tertiary-fixed-dim": "#DDBCE0",
        "on-tertiary-fixed-variant": "#573E5C",
        "surface-dim": lightDimSurface,
        "surface-bright": lightRaisedSurface,
        "surface-container-lowest": mixWithPrimary(255, 0.9),
        "surface-container-low": lightRaisedSurface,
        "surface-container": mixWithPrimary(255, 0.72),
        "surface-container-high": mixWithPrimary(255, 0.7),
        "surface-container-highest": lightDimSurface,
    },
};

const darkTheme = {
    dark: true,
    colors: {
        ...sharedPrimaryColors,
        "primary-accent": primaryFixedDim,
        "on-primary-accent": onPrimaryFixed,
        "surface-tint": primaryFixedDim,
        "primary-container": primaryShade,
        "on-primary-container": primaryFixed,
        secondary: "#BEC6DC",
        "on-secondary": "#283141",
        "secondary-container": "#3E4759",
        "on-secondary-container": "#DAE2F9",
        tertiary: "#DDBCE0",
        "on-tertiary": "#3F2844",
        "tertiary-container": "#573E5C",
        "on-tertiary-container": "#FAD8FD",
        error: "#FFB4AB",
        "on-error": "#690005",
        "error-container": "#93000A",
        "on-error-container": "#FFDAD6",
        background: darkBackground,
        "on-background": darkForeground,
        surface: darkBackground,
        "on-surface": darkForeground,
        "on-surface-container-low": darkForeground,
        "on-surface-container": darkForeground,
        "on-surface-container-high": darkForeground,
        "surface-variant": "#4B5869",
        "on-surface-variant": "#C5CFDD",
        outline: "#8E9BAC",
        "outline-variant": "#515E70",
        shadow: "#000000",
        scrim: "#000000",
        "inverse-surface": "#E8ECF3",
        "inverse-on-surface": "#263140",
        "inverse-primary": primary,
        "secondary-fixed": "#DAE2F9",
        "on-secondary-fixed": "#131C2B",
        "secondary-fixed-dim": "#BEC6DC",
        "on-secondary-fixed-variant": "#3E4759",
        "tertiary-fixed": "#FAD8FD",
        "on-tertiary-fixed": "#28132E",
        "tertiary-fixed-dim": "#DDBCE0",
        "on-tertiary-fixed-variant": "#573E5C",
        "surface-dim": darkBackground,
        "surface-bright": "#475365",
        "surface-container-lowest": "#192029",
        "surface-container-low": "#2A323E",
        "surface-container": "#333D4B",
        "surface-container-high": "#3D4858",
        "surface-container-highest": "#455162",
    },
};

export const themes = { light: lightTheme, dark: darkTheme };
