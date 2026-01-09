<template>
  <div class="flex h-screen">

    <div ref="threecanvas" class="flex-1 overflow-hidden"></div>

    <UCard class="w-96 overflow-y-auto p-4 rounded-none" :ui="{ body: 'p-0' }">
      <template #header>
        <h2 class="text-lg font-semibold">Управление сценой</h2>
      </template>

      <div class="space-y-6 p-4">
        <!-- Загрузка модели -->
        <div>
          <label class="block text-sm font-medium mb-2">Загрузите модель (GLTF/GLB)</label>
          <UInput type="file" accept=".gltf,.glb" @change="onFileChange" :ui="{ root: 'w-full' }" />
          <p class="text-xs text-gray-500 mt-1">Или перетащите файл на сцену</p>
        </div>

        <!-- Выбор модели -->
        <div v-if="selectedModelUuid">
          <label class="block text-sm font-medium mb-2">Выберите модель</label>
          <USelect v-model="selectedModelUuid" :items="modelSelectOptions" placeholder="Выберите модель"
            option-attribute="label" value-attribute="value" :ui="{ base: 'w-full' }" />
        </div>

        <!-- Режим трансформации -->
        <div v-if="selectedModelUuid">
          <label class="block text-sm font-medium mb-2">Выбор режима трансформации</label>
          <USelect v-model="transformMode" :items="transformModeOptions" option-attribute="label"
            value-attribute="value" :ui="{ base: 'w-full' }" />
        </div>

        <div v-if="selectedModelUuid">
          <h3 class="text-md font-medium mb-4">Параметры модели</h3>

          <!-- Позиция -->
          <div class="mb-4">
            <label class="block text-sm font-medium mb-2">Позиция (X / Y / Z)</label>
            <div class="grid grid-cols-3 gap-2">
              <UInput v-model.number="position.x" type="number" step="0.1" />
              <UInput v-model.number="position.y" type="number" step="0.1" />
              <UInput v-model.number="position.z" type="number" step="0.1" />
            </div>
          </div>

          <!-- Поворот в градусах -->
          <div class="mb-4">
            <label class="block text-sm font-medium mb-2">Поворот в градусах (X / Y / Z)</label>
            <div class="grid grid-cols-3 gap-2">
              <UInput v-model.number="rotation.x" type="number" step="1" />
              <UInput v-model.number="rotation.y" type="number" step="1" />
              <UInput v-model.number="rotation.z" type="number" step="1" />
            </div>
          </div>

          <!-- Масштаб -->
          <div>
            <label class="block text-sm font-medium mb-2">Масштаб (X / Y / Z)</label>
            <div class="grid grid-cols-3 gap-2">
              <UInput v-model.number="scale.x" type="number" step="0.1" min="0.1" />
              <UInput v-model.number="scale.y" type="number" step="0.1" min="0.1" />
              <UInput v-model.number="scale.z" type="number" step="0.1" min="0.1" />
            </div>
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>

<script lang="ts">
import { ref, reactive, watch, onMounted, onBeforeUnmount, markRaw } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export default {
  name: 'ThreeSceneAdvanced',

  setup() {
    const threecanvas = ref<HTMLElement | null>(null)

    const userModels = ref<THREE.Group[]>([])
    const modelSelectOptions = computed(() =>
      userModels.value.map(model => ({
        value: model.uuid,
        label: model.name || `Модель ${model.uuid.slice(0, 8)}`
      }))
    )
    const selectedModelUuid = ref<string | undefined>(undefined)
    const selectedModel = computed(() =>
      userModels.value.find(m => m.uuid === selectedModelUuid.value) ?? null
    )

    const transformMode = ref<'translate' | 'rotate' | 'scale'>('translate')
    const transformModeOptions = [
      { value: 'translate', label: 'Перемещение' },
      { value: 'rotate', label: 'Поворот' },
      { value: 'scale', label: 'Масштаб' }
    ]

    const position = reactive({ x: 0, y: 0, z: 0 })
    const rotation = reactive({ x: 0, y: 0, z: 0 })
    const scale = reactive({ x: 1, y: 1, z: 1 })

    let scene: THREE.Scene
    let camera: THREE.PerspectiveCamera
    let renderer: THREE.WebGLRenderer
    let orbitControls: InstanceType<typeof OrbitControls>
    let transformControls: InstanceType<typeof TransformControls>
    let directionalLight: THREE.DirectionalLight
    let pointLight: THREE.PointLight
    let hemiLight: THREE.HemisphereLight

    let animationFrameId: number | null = null

    onMounted(() => {
      const container = threecanvas.value
      if (!container) return

      scene = new THREE.Scene()
      scene.background = new THREE.Color(0x111111)

      camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000)
      camera.position.set(4, 3, 6)

      renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(container.clientWidth, container.clientHeight)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      container.appendChild(renderer.domElement)

      // Управление камерой
      orbitControls = markRaw(new OrbitControls(camera, renderer.domElement))
      orbitControls.enableDamping = true
      orbitControls.dampingFactor = 0.05

      // Управление параметрами модели
      transformControls = markRaw(new TransformControls(camera, renderer.domElement))
      transformControls.mode = transformMode.value
      scene.add(transformControls.getHelper())

      transformControls.addEventListener('dragging-changed', (event) => {
        orbitControls.enabled = !event.value
      })
      transformControls.addEventListener('objectChange', updateNumericalInputs)

      // Выбор по клику
      const raycaster = new THREE.Raycaster()
      const mouse = new THREE.Vector2()

      const onMouseDown = (event: MouseEvent) => {
        if (transformControls.dragging) return

        mouse.x = (event.clientX / container.clientWidth) * 2 - 1
        mouse.y = -(event.clientY / container.clientHeight) * 2 + 1

        raycaster.setFromCamera(mouse, camera)
        const intersects = raycaster.intersectObjects(userModels.value, true)

        if (intersects.length > 0 && intersects[0]) {
          let obj = intersects[0].object
          while (obj.parent && obj.type !== 'Scene') {
            if (userModels.value.includes(obj as THREE.Group)) {
              selectedModelUuid.value = (obj as THREE.Group).uuid
              break
            }
            obj = obj.parent
          }
        }
      }
      container.addEventListener('mousedown', onMouseDown)

      // Drag-n-drop
      container.addEventListener('dragover', (e) => e.preventDefault())
      container.addEventListener('drop', (e) => {
        e.preventDefault()
        const file = e.dataTransfer?.files[0]
        if (file) loadModel(file)
      })

      scene.add(new THREE.AmbientLight(0x404040, 1))

      directionalLight = new THREE.DirectionalLight(0xffffff, 1.5)
      directionalLight.position.set(5, 10, 7)
      directionalLight.castShadow = true
      directionalLight.shadow.mapSize.width = 2048
      directionalLight.shadow.mapSize.height = 2048
      scene.add(directionalLight)

      pointLight = new THREE.PointLight(0xffffff, 5, 20)
      pointLight.position.set(-3, 5, -3)
      pointLight.castShadow = true
      scene.add(pointLight)

      hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5)
      hemiLight.position.set(0, 20, 0)
      scene.add(hemiLight)

      const animate = () => {
        animationFrameId = requestAnimationFrame(animate)
        orbitControls.update()
        renderer.render(scene, camera)
      }
      animate()

      const onResize = () => {
        camera.aspect = container.clientWidth / container.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(container.clientWidth, container.clientHeight)
      }
      window.addEventListener('resize', onResize)
    })

    const loadModel = (file: File) => {
      const loader = new GLTFLoader()
      loader.load(URL.createObjectURL(file), (gltf) => {
        const model = gltf.scene
        model.name = file.name || `Model ${userModels.value.length + 1}`
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        scene.add(model)
        userModels.value.push(model)
        selectedModelUuid.value = model.uuid
      }, undefined, (error) => {
        console.error('Error loading model:', error)
      })
    }

    const onFileChange = (event: Event) => {
      const target = event.target as HTMLInputElement
      const file = target.files?.[0]
      if (file) loadModel(file)
    }

    const updateNumericalInputs = () => {
      if (!selectedModel.value) return
      position.x = selectedModel.value.position.x
      position.y = selectedModel.value.position.y
      position.z = selectedModel.value.position.z

      rotation.x = THREE.MathUtils.radToDeg(selectedModel.value.rotation.x)
      rotation.y = THREE.MathUtils.radToDeg(selectedModel.value.rotation.y)
      rotation.z = THREE.MathUtils.radToDeg(selectedModel.value.rotation.z)

      scale.x = selectedModel.value.scale.x
      scale.y = selectedModel.value.scale.y
      scale.z = selectedModel.value.scale.z
    }

    // Watch selected model
    watch(selectedModel, (newModel) => {
      if (newModel) {
        transformControls.attach(newModel)
        updateNumericalInputs()
      } else {
        transformControls.detach()
      }
    })

    watch(transformMode, (newMode) => {
      transformControls.mode = newMode
    })

    watch(position, () => {
      if (selectedModel.value) selectedModel.value.position.set(position.x, position.y, position.z)
    }, { deep: true })

    watch(rotation, () => {
      if (selectedModel.value) {
        selectedModel.value.rotation.set(
          THREE.MathUtils.degToRad(rotation.x),
          THREE.MathUtils.degToRad(rotation.y),
          THREE.MathUtils.degToRad(rotation.z)
        )
      }
    }, { deep: true })

    watch(scale, () => {
      if (selectedModel.value) selectedModel.value.scale.set(scale.x, scale.y, scale.z)
    }, { deep: true })

    onBeforeUnmount(() => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', () => { })
      orbitControls?.dispose()
      transformControls?.dispose()
      renderer?.dispose()
    })

    return {
      threecanvas,
      onFileChange,
      selectedModelUuid,
      modelSelectOptions,
      transformMode,
      transformModeOptions,
      position,
      rotation,
      scale
    }
  }
}
</script>