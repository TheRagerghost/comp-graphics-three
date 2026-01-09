import { prerenderRoutes } from "nuxt/app";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: false,

  $production: {
    app: {
      baseURL: "/comp-graphics-three/",
    },

    nitro: {
      preset: "github-pages",
    },
  },

  $development: {
    devtools: {
      enabled: true,
    },
  },

  modules: ["@nuxt/eslint", "@nuxt/ui"],

  css: ["~/assets/css/main.css"],

  compatibilityDate: "2025-01-15",

  eslint: {
    config: {
      stylistic: {
        commaDangle: "never",
        braceStyle: "1tbs",
      },
    },
  },
});
