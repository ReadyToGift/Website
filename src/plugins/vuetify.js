import { mdiCheck, mdiClose } from "@mdi/js";
import { createVuetify } from "vuetify";
import { md3 } from "vuetify/blueprints";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";
import { $prefs } from "@/stores/prefs";
import { themes } from "./vuetify-theme";

export default createVuetify({
    blueprint: md3,
    defaults: {
        VSwitch: {
            color: "primary-accent",
            falseIcon: mdiClose,
            trueIcon: mdiCheck,
        },
    },
    display: {
        mobileBreakpoint: "sm",
        thresholds: {
            xs: 0,
            sm: 768,
            md: 960,
            lg: 1280,
            xl: 1920,
            xxl: 2560,
        },
    },
    icons: {
        defaultSet: "mdi",
        aliases,
        sets: {
            mdi,
        },
    },
    theme: {
        defaultTheme: $prefs.value.darkMode ? "dark" : "light",
        themes,
    },
});
