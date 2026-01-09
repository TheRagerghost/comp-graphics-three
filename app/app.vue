<script setup>
useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: 'en'
  }
})
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>

        <NuxtLink to="/">
          <h1 class="text-xl font-bold">HOME</h1>
        </NuxtLink>
        <div class="ml-8 flex gap-4">
          <NuxtLink to="/part-1">
            <h1 class="text-l hover:text-primary">PART 1</h1>
          </NuxtLink>
          <NuxtLink to="/part-2">
            <h1 class="text-l hover:text-primary">PART 2</h1>
          </NuxtLink>
          <NuxtLink to="/part-3">
            <h1 class="text-l hover:text-primary">PART 3</h1>
          </NuxtLink>
          <!-- <NuxtLink to="/">
            <h1 class="text-l hover:text-primary">PART 4</h1>
          </NuxtLink> -->
        </div>
      </template>

      <template #right>
        <UColorModeButton />
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <USeparator icon="i-simple-icons-nuxtdotjs" />

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">
          Built with Nuxt • © {{ new Date().getFullYear() }} • by Vishnyakov Andrey
        </p>
      </template>

      <template #right>
        <UButton to="https://github.com/TheRagerghost/comp-graphics-three" target="_blank" icon="i-simple-icons-github"
          aria-label="GitHub" color="neutral" variant="ghost" />
      </template>
    </UFooter>
  </UApp>
</template>
