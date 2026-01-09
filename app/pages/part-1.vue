<template>
  <div class="flex h-screen">

    <div ref="threecanvas" class="flex-1 overflow-hidden"></div>

    <UCard class="w-80 overflow-y-auto p-4 rounded-none" :ui="{ body: 'p-0' }">
      <template #header>
        <h2 class="text-lg font-semibold">Управление сценой</h2>
      </template>

      <div class="space-y-6">
        <div>
          <label class="block text-sm font-medium mb-2">Интенсивность направленного света</label>
          <USlider v-model="directionalIntensity" :min="0" :max="5" :step="0.1" show-tooltip />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Цвет направленного света</label>
          <UInput v-model="directionalColor" type="color" class="w-full" />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Интенсивность точечного света</label>
          <USlider v-model="pointIntensity" :min="0" :max="10" :step="0.1" show-tooltip />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Цвет сферы</label>
          <UInput v-model="sphereColor" type="color" class="w-full" />
        </div>
      </div>
    </UCard>
  </div>
</template>

<script lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, markRaw } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export default {
  name: 'ThreeScene',

  setup() {
    const threecanvas = ref<HTMLElement | null>(null)

    const directionalIntensity = ref(1.5)
    const directionalColor = ref('#ffffff')
    const pointIntensity = ref(5)
    const sphereColor = ref('#ff8800')

    let scene: THREE.Scene
    let camera: THREE.PerspectiveCamera
    let renderer: THREE.WebGLRenderer
    let controls: InstanceType<typeof OrbitControls>
    let directionalLight: THREE.DirectionalLight
    let pointLight: THREE.PointLight
    let hemiLight: THREE.HemisphereLight
    let sphere: THREE.Mesh

    let animationFrameId: number | null = null

    onMounted(() => {
      const container = threecanvas.value
      if (!container) return

      scene = new THREE.Scene()
      scene.background = new THREE.Color(0x111111)

      camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
      )
      camera.position.set(4, 3, 6)

      // Рендерер
      renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(container.clientWidth, container.clientHeight)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      container.appendChild(renderer.domElement)

      // Управление
      controls = markRaw(new OrbitControls(camera, renderer.domElement))
      controls.enableDamping = true
      controls.dampingFactor = 0.05

      // Свет (направленный, точечный, полусфера)
      scene.add(new THREE.AmbientLight(0x404040, 1))

      directionalLight = new THREE.DirectionalLight(0xffffff, directionalIntensity.value)
      directionalLight.position.set(5, 10, 7)
      directionalLight.castShadow = true
      directionalLight.shadow.mapSize.width = 2048
      directionalLight.shadow.mapSize.height = 2048
      scene.add(directionalLight)

      pointLight = new THREE.PointLight(0xffffff, pointIntensity.value, 20)
      pointLight.position.set(-3, 5, -3)
      pointLight.castShadow = true
      scene.add(pointLight)

      hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5)
      hemiLight.position.set(0, 20, 0)
      scene.add(hemiLight)

      // Объекты
      // Плоскость (BufferGeometry)
      const planeGeometry = new THREE.BufferGeometry()
      planeGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        -5, -5, 0,
        5, -5, 0,
        5, 5, 0,
        -5, 5, 0
      ]), 3))
      planeGeometry.setIndex(new THREE.BufferAttribute(new Uint32Array([0, 1, 2, 0, 2, 3]), 1))
      planeGeometry.computeVertexNormals()

      const plane = new THREE.Mesh(
        planeGeometry,
        new THREE.MeshStandardMaterial({ color: 0x888888 })
      )
      plane.rotation.x = -Math.PI / 2
      plane.receiveShadow = true
      scene.add(plane)

      // Пирамида (BufferGeometry)
      const pyramidGeometry = new THREE.BufferGeometry();

      const vertices = new Float32Array([
        // Вершина
        0, -1.5, 0,
        // Основание
        -1, 1.5, -1,
        1, 1.5, -1,
        1, 1.5, 1,
        -1, 1.5, 1,
      ]);

      pyramidGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

      // Индексы
      const indices = [
        // Стороны
        0, 1, 2,
        0, 2, 3,
        0, 3, 4,
        0, 4, 1,
        // Основание
        1, 4, 3,
        1, 3, 2
      ];

      pyramidGeometry.setIndex(indices)

      pyramidGeometry.computeVertexNormals();

      const pyramidMaterial = new THREE.MeshStandardMaterial({
        color: 0x00aaff,
        metalness: 0.1,
        roughness: 0.7
      });

      const pyramid = new THREE.Mesh(pyramidGeometry, pyramidMaterial);
      pyramid.position.set(-2, 3, 2);
      pyramid.scale.setScalar(0.8);
      pyramid.castShadow = true;
      pyramid.receiveShadow = true;

      scene.add(pyramid);

      // Куб + текстура
      const textureLoader = new THREE.TextureLoader()
      textureLoader.load('https://threejs.org/examples/textures/uv_grid_opengl.jpg', (texture) => {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.5, 1.5),
          new THREE.MeshStandardMaterial({ map: texture })
        )
        cube.position.set(2, 0.75, 0)
        cube.castShadow = true
        cube.receiveShadow = true
        scene.add(cube)
      })

      // Сфера
      const sphereGeometry = new THREE.SphereGeometry(1, 32, 32)
      const sphereMaterial = new THREE.MeshStandardMaterial({ color: sphereColor.value })
      sphere = new THREE.Mesh(sphereGeometry, sphereMaterial)
      sphere.position.set(0, 1, -2)
      sphere.castShadow = true
      sphere.receiveShadow = true
      scene.add(sphere)

      const animate = () => {
        animationFrameId = requestAnimationFrame(animate)
        controls.update()
        renderer.render(scene, camera)
      }
      animate()

      const onResize = () => {
        if (!container) return
        camera.aspect = container.clientWidth / container.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(container.clientWidth, container.clientHeight)
      }
      window.addEventListener('resize', onResize)
    })

    // Синхронизация значений
    watch(directionalIntensity, (v) => { directionalLight.intensity = v })
    watch(directionalColor, (v) => { directionalLight.color.set(v) })
    watch(pointIntensity, (v) => { pointLight.intensity = v })
    watch(sphereColor, (v) => {
      if (sphere?.material instanceof THREE.MeshStandardMaterial) {
        sphere.material.color.set(v)
      }
    })

    onBeforeUnmount(() => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', () => { })
      controls?.dispose()
      renderer?.dispose()
    })

    return {
      threecanvas,
      directionalIntensity,
      directionalColor,
      pointIntensity,
      sphereColor
    }
  }
}
</script>