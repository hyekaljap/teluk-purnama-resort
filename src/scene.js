// The bay at night. The water and sky are a shader; the palms are 3D models standing in front of it.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { BAY_VERT, BAY_FRAG, PALM_VERT, PALM_FRAG } from './shaders.js'
import moonFace from './assets/moon-face.webp?inline'
import moonRelief from './assets/moon-relief.webp?inline'
import tallGlb from './assets/palm-tall.glb?inline'
import tallLeaf from './assets/palm-tall-leaf.webp?inline'
import tallTrunk from './assets/palm-tall-trunk.webp?inline'
import tallStem from './assets/palm-tall-stem.webp?inline'
import cocoGlb from './assets/palm-coconut.glb?inline'
import cocoLeaf from './assets/palm-coconut-leaf.webp?inline'
import cocoTrunk from './assets/palm-coconut-trunk.webp?inline'

export const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
export const moonImages = () => (moonImages.p ??= Promise.all([loadImage(moonFace), loadImage(moonRelief)]))

async function texture(src, { flip = false, repeat = true } = {}) {
  const t = new THREE.Texture(typeof src === 'string' ? await loadImage(src) : src)
  t.flipY = flip; t.anisotropy = 8; t.needsUpdate = true
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
// To use another palm: export it as a .glb with parts named leaf, stem and trunk, and point to it here.
async function model(glb, images) {
  const bytes = Uint8Array.from(atob(glb.slice(glb.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer
  const gltf = await new GLTFLoader().parseAsync(bytes, '')
  const parts = []
  gltf.scene.traverse((o) => o.isMesh && parts.push({ name: o.name, geometry: o.geometry }))
  for (const p of parts) p.map = await texture(images[p.name])
  return parts
}
let palms
const loadPalms = () => (palms ??= Promise.all([
  model(tallGlb, { leaf: tallLeaf, trunk: tallTrunk, stem: tallStem }),
  model(cocoGlb, { leaf: cocoLeaf, trunk: cocoTrunk }),
]).then(([tall, coco]) => ({
  tall: { parts: tall, crown: new THREE.Vector3(1.3, 12.3, 0) },
  coco: { parts: coco, crown: new THREE.Vector3(-1.75, 8.5, 1.4) },
})))

const EYE = 5 // the view is from a deck, 5 metres up

// Where everything sits in each view. `a` is width / height. The screen is 1 unit tall, with 0 in the middle.
// Palms: `crown` places the top of the tree on the screen, `foot` stands it on the sand. `far` is metres away.
const WIDE = {
  hero: (a) => ({ hor: -0.27, moon: [a / 2 - 0.47, 0.13], moonR: 0.18, high: 1, fg: [0, 0, 0] }),
  beach: (a) => ({ hor: 0, moon: [a * 0.14, 0.27], moonR: 0.075, high: 0.8, fg: [1, 0, 0] }),
  hill: (a) => ({ hor: 0.13, moon: [a * 0.2, 0.33], moonR: 0.06, high: 3.2, fg: [0, 1, 0] }),
  pier: (a) => ({ hor: 0.03, moon: [a * 0.17, 0.27], moonR: 0.08, high: 0.9, fg: [0, 0, 1] }),
}
const NARROW = {
  hero: (a) => ({ hor: -0.305, moon: [a / 2 - 0.14, -0.15], moonR: 0.09, high: 1, fg: [0, 0, 0] }),
  beach: () => ({ hor: 0, moon: [-0.12, 0.19], moonR: 0.075, high: 0.8, fg: [1, 0, 0] }),
  hill: () => ({ hor: 0.07, moon: [0.1, 0.22], moonR: 0.06, high: 3.2, fg: [0, 1, 0] }),
  pier: () => ({ hor: 0, moon: [0.1, 0.19], moonR: 0.08, high: 0.9, fg: [0, 0, 1] }),
}
const PALMS = {
  hero: [
    { kind: 'tall', far: 17, turn: 2.75, lamp: 1, wide: (a) => ({ crown: [a / 2 - 0.05, 0.02] }), narrow: (a) => ({ crown: [a / 2 + 0.02, -0.2], far: 34 }) },
    { kind: 'coco', far: 23, turn: 0.35, lamp: 0.8, wide: (a) => ({ crown: [a / 2 - 0.27, -0.2] }) },
  ],
  beach: [
    { kind: 'coco', far: 16, turn: 0.2, lamp: 1, wide: (a) => ({ foot: a / 2 - 0.2 }), narrow: (a) => ({ foot: a / 2 - 0.06, far: 19 }) },
    { kind: 'tall', far: 21, turn: 2.6, lamp: 0.8, wide: (a) => ({ foot: a / 2 - 0.02 }) },
  ],
  hill: Array.from({ length: 17 }, (_, i) => {
    const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
    const near = 1 - i / 17, far = 50 - near * 33
    const spot = (a) => ({ crown: [((i * 0.618 + 0.13) % 1 - 0.5) * (a + 0.1), -0.1 - near * 0.3 + (r(1) - 0.5) * 0.05], far })
    return { kind: i % 3 ? 'coco' : 'tall', far, turn: r(2) * 6.28, size: 0.85 + r(3) * 0.3, lamp: 0, wide: spot, narrow: i % 2 ? spot : null }
  }),
  pier: [{ kind: 'tall', far: 20, turn: 2.9, lamp: 0.8, wide: (a) => ({ crown: [a / 2 - 0.03, 0.12] }), narrow: null }],
  // a row of palms on the point across the bay, seen in every view
  shore: Array.from({ length: 11 }, (_, i) => {
    const r = (n) => { const x = Math.sin(i * 7.13 + n * 31.7) * 9631.7; return x - Math.floor(x) }
    const spot = (a) => ({ shore: -a / 2 + 0.60 + i * 0.043 + r(1) * 0.03 })
    return { kind: r(4) > 0.45 ? 'coco' : 'tall', far: 250 + r(2) * 90, turn: r(3) * 6.28, size: 0.9 + r(5) * 0.35, lamp: 0, wide: spot, narrow: spot }
  }),
}

export async function createBay(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace // the shaders already give finished colours
  renderer.autoClear = false
  const smooth = renderer.getContext().getContextAttributes().antialias

  const [kinds, moonPics] = await Promise.all([loadPalms(), moonImages()])
  const u = {}
  for (const n of ['t', 'phase', 'hor', 'moonR', 'high', 'left', 'moonOn', 'lit', 'calm']) u[n] = { value: 0 }
  Object.assign(u, {
    res: { value: new THREE.Vector2() }, moon: { value: new THREE.Vector2() }, fg: { value: new THREE.Vector3() }, feet: { value: new THREE.Vector4(99, 99, 99, 99) }, moonDir: { value: new THREE.Vector3() },
    tFace: { value: await texture(moonPics[0], { flip: true, repeat: false }) }, tRelief: { value: await texture(moonPics[1], { flip: true, repeat: false }) },
  })

  const back = new THREE.Scene()
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BAY_VERT, fragmentShader: BAY_FRAG, depthTest: false, depthWrite: false }))
  screen.frustumCulled = false; back.add(screen)

  const front = new THREE.Scene(), camera = new THREE.PerspectiveCamera(53.1301, 1, 0.5, 600)
  const groups = {}
  function build(view) {
    const fade = { value: 0 }, group = new THREE.Group()
    const trees = PALMS[view].map((spec, i) => {
      const kind = kinds[spec.kind], tree = new THREE.Group(), own = { fade, seed: { value: i * 1.9 + spec.turn }, lamp: { value: new THREE.Vector3() }, lampOn: { value: spec.lamp }, haze: { value: view === 'shore' ? 0.55 : 0 }, hazeCol: { value: new THREE.Color() } }
      for (const p of kind.parts) {
        const leaf = p.name === 'leaf', mesh = new THREE.Mesh(p.geometry, new THREE.ShaderMaterial({
          uniforms: { ...u, ...own, crown: { value: kind.crown }, map: { value: p.map }, size: { value: new THREE.Vector2(p.map.image.width, p.map.image.height) } },
          vertexShader: PALM_VERT, fragmentShader: PALM_FRAG, side: THREE.DoubleSide, alphaToCoverage: leaf,
          defines: { ...(leaf && { CUTOUT: 1 }), ...(!smooth && { HARD: 1 }), ...(p.name !== 'trunk' && { CROWN: 1 }) },
        }))
        mesh.frustumCulled = false; tree.add(mesh)
      }
      group.add(tree)
      return { spec, kind, tree, own }
    })
    front.add(group)
    return (groups[view] = { group, trees, fade })
  }

  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  function place(view, a, hor) {
    const { group, trees } = groups[view], feet = []
    for (const { spec, kind, tree, own } of trees) {
      const at = (a > 1.25 ? spec.wide : spec.narrow)?.(a)
      tree.visible = !!at
      if (!at) continue
      const far = at.far || spec.far, size = spec.size || 1
      tree.scale.setScalar(size); tree.rotation.y = spec.turn
      if (at.crown) {
        v.copy(kind.crown).multiplyScalar(size).applyAxisAngle(up, spec.turn)
        tree.position.set(at.crown[0] * far, (at.crown[1] - hor) * far, -far).sub(v)
      } else if (at.shore !== undefined) tree.position.set(at.shore * far, 0.004 * far, -far)
      else { tree.position.set(at.foot * far, -EYE, -far); feet.push(at.foot * far, far) }
      own.lamp.value.copy(tree.position).add(v.set(-0.9, 1.2, 2.2))
    }
    if (view === 'beach') { while (feet.length < 4) feet.push(999, 1); u.feet.value.fromArray(feet) }
    group.visible = true
  }

  // One frame. `state` has: view, phase, t, dt, calm (no motion), w, h.
  let cur = null
  return function draw(state) {
    const { w, h, calm, dt } = state, a = w / h, goal = (a > 1.25 ? WIDE : NARROW)[state.view](a), k = calm || !cur ? 1 : 1 - Math.exp(-dt * 3.2)
    cur = cur ? Object.fromEntries(Object.entries(goal).map(([n, x]) => [n, Array.isArray(x) ? x.map((y, i) => cur[n][i] + (y - cur[n][i]) * k) : cur[n] + (x - cur[n]) * k])) : goal
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    u.res.value.set(w, h); u.moon.value.fromArray(cur.moon); u.fg.value.fromArray(cur.fg)
    u.t.value = state.t; u.phase.value = state.phase; u.left.value = -a / 2; u.moonOn.value = 1; u.calm.value = calm ? 0.6 : 1
    for (const n of ['hor', 'moonR', 'high']) u[n].value = cur[n]
    u.lit.value = Math.pow((1 - Math.cos(state.phase * 2 * Math.PI)) / 2, 1.15)
    u.moonDir.value.set(cur.moon[0], cur.moon[1] - cur.hor, -1).normalize()

    camera.aspect = a; camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = -2 * cur.hor // move the horizon without tilting the camera

    for (const view of [state.view, 'shore']) groups[view] ??= build(view)
    for (const [view, g] of Object.entries(groups)) {
      const on = view === state.view || view === 'shore'
      g.fade.value = calm || view === 'shore' ? +on : Math.min(1, Math.max(0, g.fade.value + (on ? dt : -dt) * 2.2))
      g.group.visible = g.fade.value > 0.01
      if (g.group.visible) place(view, a, view === state.view || view === 'shore' ? cur.hor : g.hor ?? cur.hor)
      if (on) g.hor = cur.hor
    }
    const L = u.lit.value
    for (const { own } of groups.shore.trees) own.hazeCol.value.setRGB(0.008 + 0.020 * L, 0.009 + 0.020 * L, 0.022 + 0.040 * L)

    renderer.clear(); renderer.render(back, camera); renderer.clearDepth(); renderer.render(front, camera)
  }
}
