<template>
  <div ref="container" class="w-full h-screen"></div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const container = ref<HTMLElement | null>(null)

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let cube: THREE.Mesh
let controls: InstanceType<typeof OrbitControls>
let clock: THREE.Clock

onMounted(() => {
  if (!container.value) return

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a0a1f)

  camera = new THREE.PerspectiveCamera(
    60,
    container.value.clientWidth / container.value.clientHeight,
    0.1,
    100
  )
  camera.position.set(0, 0, 4.2)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(container.value.clientWidth, container.value.clientHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  container.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.07
  controls.enableZoom = true

  clock = new THREE.Clock()

  // ------------------------------
  //   Голографическая Радуга
  // ------------------------------
  const vertexShader = `
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vViewPosition;

    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
    }
  `

  const fragmentShader = `
    uniform float time;
    uniform float fresnelPower;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vViewPosition;

    float hash(vec3 p) {
      return fract(sin(dot(p, vec3(12.9898, 78.233, 45.5432))) * 43758.5453);
    }

    float noise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }

    void main() {
    
      vec3 viewDir = normalize(vViewPosition);
      float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), fresnelPower);

      // Радуга
      vec3 rainbow = 0.5 + 0.5 * cos(time + vUv.xyx * 3.0 + vec3(0,2,4));

      // Шум
      float n = noise(vNormal * 3.0 + time * 0.4) * 0.7;
      rainbow += vec3(n * 0.4, n * -0.2, n * 0.3);

      // Свечение и скан линии
      float scan = sin(vUv.y * 120.0 - time * 30.0) * 0.08;
      vec3 color = rainbow * (0.6 + fresnel * 1.8) + vec3(0.1, 0.4, 0.9) * fresnel * 1.2;
      color += vec3(scan);

      // Хроматическая аберрация
      color.r += fresnel * 0.12;
      color.b -= fresnel * 0.09;

      gl_FragColor = vec4(color, 0.92 + fresnel * 0.08);
    }
  `

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      fresnelPower: { value: 3.2 }
    },
    vertexShader,
    fragmentShader,
    side: THREE.DoubleSide,
    transparent: true,
    wireframe: false
  })

  const geometry = new THREE.BoxGeometry(2.2, 2.2, 2.2)
  cube = new THREE.Mesh(geometry, material)
  scene.add(cube)

  // Анимация
  const animate = () => {
    const t = clock.getElapsedTime()

    if (material.uniforms.time)
      material.uniforms.time.value = t

    // Вращение
    cube.rotation.x = Math.sin(t * 0.3) * 0.12
    cube.rotation.y = t * 0.18
    cube.position.y = Math.sin(t * 0.7) * 0.15

    controls.update()
    renderer.render(scene, camera)
    requestAnimationFrame(animate)
  }

  animate()

  const onResize = () => {
    if (!container.value) return
    camera.aspect = container.value.clientWidth / container.value.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.value.clientWidth, container.value.clientHeight)
  }

  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', () => { })
  renderer?.dispose()
})
</script>