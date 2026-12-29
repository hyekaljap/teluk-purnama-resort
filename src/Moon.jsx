import { useEffect, useRef } from 'react'
import { MOON } from './shaders.js'
import { moonImages } from './scene.js'

// One hidden canvas draws the real moon for any phase; each small moon on the page is a copy of it.
let painter
const getPainter = () => (painter ??= moonImages().then((pics) => {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false })
  if (!gl) return null
  const prog = gl.createProgram()
  const add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s) }
  add(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 q;void main(){q=a*1.02;gl_Position=vec4(a,0.,1.);}')
  add(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 q;uniform float phase,px;${MOON}void main(){vec4 m=realMoon(q,phase,px,.018);gl_FragColor=vec4(pow(clamp(m.rgb*1.15+vec3(.006,.008,.022),0.,1.),vec3(1./2.2)),m.a);}`)
  gl.linkProgram(prog); gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0)
  pics.forEach((pic, i) => {
    // sizes that are powers of two, so the browser can make smooth small copies
    const c = document.createElement('canvas'); c.width = 1024; c.height = i ? 512 : 1024; c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height)
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(prog, i ? 'tRelief' : 'tFace'), i)
  })
  return (phase, size) => {
    canvas.width = canvas.height = size; gl.viewport(0, 0, size, size)
    gl.uniform1f(gl.getUniformLocation(prog, 'phase'), phase); gl.uniform1f(gl.getUniformLocation(prog, 'px'), 2 / size)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    return canvas
  }
}))

export default function Moon({ phase }) {
  const ref = useRef()
  useEffect(() => {
    let live = true
    const el = ref.current
    const paint = () => getPainter().then((draw) => {
      const size = Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 2))
      if (!live || !draw || !size) return
      const big = draw(phase, Math.min(1024, size < 120 ? size * 2 : size)) // small moons are drawn at double size, then shrunk
      el.width = el.height = size
      const c = el.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, size, size)
    }).catch(() => {})
    const ro = new ResizeObserver(paint); ro.observe(el)
    return () => { live = false; ro.disconnect() }
  }, [phase])
  return <canvas ref={ref} className="moon" aria-hidden="true" />
}
