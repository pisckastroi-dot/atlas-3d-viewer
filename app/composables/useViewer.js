import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const state = reactive({ model: null, loading: false, progress: 0, error: '', tree: [], selected: null, count: 0 })
let renderer, scene, camera, controls, sun, ground, root, observer, ticket = 0, picked
const objects = new Map()

function init(el) {
  try { renderer = new THREE.WebGLRenderer({ antialias: true }) }
  catch (e) { console.error(e); state.error = 'Браузер не поддерживает WebGL'; return }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  el.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#1b2430')
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500)
  controls = new OrbitControls(camera, renderer.domElement)
  sun = new THREE.DirectionalLight(0xffffff, 2.5)
  sun.position.set(8, 16, 10)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 })
  sun.shadow.normalBias = 0.02
  ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(sun, ground, new THREE.HemisphereLight(0xffffff, 0x445566, 1.8))
  observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el
    if (!w || !h) return
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  })
  observer.observe(el)
  let down
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
  renderer.domElement.addEventListener('pointerup', e => {
    if (e.button === 0 && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) pick(e)
  })
  renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera) })
  resetCamera()
}

function resetCamera() {
  if (!camera) return
  const size = root ? new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()) : new THREE.Vector3(10, 5, 10)
  const fov = THREE.MathUtils.degToRad(camera.fov / 2)
  const dist = (size.length() / 2) / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * camera.aspect)))
  controls.target.set(0, size.y / 2, 0)
  camera.position.copy(controls.target).add(new THREE.Vector3(1, 0.7, 1).setLength(dist * 1.05))
  controls.update()
}

function dispose(obj) {
  obj.traverse(o => {
    o.geometry?.dispose()
    for (const m of [o.material].flat().filter(Boolean)) {
      Object.values(m).forEach(v => v?.isTexture && v.dispose())
      m.dispose()
    }
  })
}

async function load(model) {
  if (!renderer) return
  const id = ++ticket
  select(null)
  if (root) { scene.remove(root); dispose(root); root = null }
  objects.clear()
  Object.assign(state, { model, loading: true, progress: 0, error: '', tree: [], count: 0 })
  try {
    const gltf = await new GLTFLoader().loadAsync(model.modelUrl, e => {
      if (id === ticket && e.total) state.progress = Math.min(100, e.loaded / e.total * 100)
    })
    if (id !== ticket) return dispose(gltf.scene)
    const content = gltf.scene
    const box = new THREE.Box3().setFromObject(content)
    if (box.isEmpty()) throw new Error('empty model')
    const center = box.getCenter(new THREE.Vector3())
    const scale = 10 / Math.max(...box.getSize(new THREE.Vector3()).toArray())
    content.position.set(-center.x, -box.min.y, -center.z)
    root = new THREE.Group()
    root.add(content)
    root.scale.setScalar(scale)
    content.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true } })
    scene.add(root)
    state.tree = content.children.map(node).filter(Boolean)
    resetCamera()
  } catch (e) {
    console.error(e)
    if (id === ticket) state.error = 'Не удалось загрузить модель. Проверьте, что файл существует и является корректным GLB или glTF.'
  } finally {
    if (id === ticket) state.loading = false
  }
}

function node(o) {
  const children = o.children.map(node).filter(Boolean)
  if (!o.isMesh && !children.length) return null
  objects.set(o.uuid, o)
  if (o.isMesh) state.count++
  return { id: o.uuid, name: o.userData.title || o.name || 'Без названия', visible: o.visible, children }
}

const shown = o => !o || (o.visible && shown(o.parent))

function pick(e) {
  if (!root) return
  const r = renderer.domElement.getBoundingClientRect()
  const ray = new THREE.Raycaster()
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera)
  select(ray.intersectObject(root, true).find(h => shown(h.object))?.object.uuid)
}

function select(id) {
  picked?.traverse(o => {
    if (!o.userData.original) return
    ;[o.material].flat().forEach(m => m.dispose())
    o.material = o.userData.original
    delete o.userData.original
  })
  picked = objects.get(id)
  state.selected = null
  if (!picked) return
  picked.traverse(o => {
    if (!o.isMesh) return
    o.userData.original = o.material
    const copy = m => {
      const c = m.clone()
      if (c.emissive) { c.emissive.set('#ff9d00'); c.emissiveIntensity = 0.6; c.emissiveMap = null }
      else c.color.set('#ff9d00')
      return c
    }
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material)
  })
  const data = { ...picked.userData, ...state.model.objects?.[picked.name] }
  delete data.original
  delete data.name
  const size = new THREE.Box3().setFromObject(picked).getSize(new THREE.Vector3()).divideScalar(root.scale.x)
  const mats = picked.isMesh ? [picked.userData.original].flat().map(m => m.name).filter(Boolean).join(', ') : ''
  const { title, type, category, description, material, ...extra } = data
  state.selected = {
    id, key: picked.name || id, name: title || picked.name, type: type || (picked.isMesh ? 'Элемент' : 'Группа'),
    category: category || state.model.category, description, material: material || mats,
    size: size.toArray().map(n => n.toFixed(2)).join(' × '), extra
  }
}

function toggle(item) {
  item.visible = !item.visible
  objects.get(item.id).visible = item.visible
  if (picked && !shown(picked)) select(null)
}

function destroy() {
  ticket++
  select(null)
  observer?.disconnect()
  controls?.dispose()
  if (root) dispose(root)
  if (ground) dispose(ground)
  renderer?.setAnimationLoop(null)
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = root = null
  objects.clear()
}

export const useViewer = () => ({ state, init, load, select, toggle, resetCamera, destroy })
