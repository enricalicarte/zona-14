// Fondo con desenfoque de cámara, brillo de los focos y color de cine
import * as THREE from 'three';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), esc = new THREE.Scene().add(quad), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
const VS = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
const DOF = mat(`varying vec2 u; uniform sampler2D c, z; uniform float n, f, foco, K, mx, asp, brillo; uniform vec2 px;
 float dist(vec2 p) { float d = texture2D(z, p).x * 2. - 1.; return 2. * n * f / (f + n - d * (f - n)); }
 float coc(float d) { return clamp((1. - foco / d) * K, -mx * .5, mx); }
 void main() { float d0 = dist(u), c0 = abs(coc(d0)); vec3 s = vec3(0.); float w = 0.; const int N = 200;
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)) * mx, a = float(i) * 2.39996; vec2 p = u + vec2(cos(a), sin(a)) * r * px; float d = dist(p), c_ = abs(coc(d)); if (d > d0) c_ = min(c_, max(c0, 1.) * 1.6); float k = smoothstep(r - 1.2, r + 1.2, c_ + .6); vec3 q = min(texture2D(c, p).rgb, vec3(24.)); float l = max(q.r, max(q.g, q.b)); k *= (1. + brillo * smoothstep(.9, 3., l)) / max(1., c_ * c_ * .02 + 1.) ; s += q * k; w += k; }
  gl_FragColor = vec4(w > 0. ? s / w : texture2D(c, u).rgb, 1.); }`, { c: { value: null }, z: { value: null }, n: { value: .1 }, f: { value: 900 }, foco: { value: 5 }, K: { value: 30 }, mx: { value: 30 }, asp: { value: 1 }, brillo: { value: 2 }, px: { value: new THREE.Vector2() } });
const FIN = mat(`varying vec2 u; uniform sampler2D c; uniform float ex, sat; vec3 aces(vec3 v) { v *= ex; mat3 A = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v = A * (v / .6); v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); return clamp(B * v, 0., 1.); }
 void main() { vec3 v = aces(texture2D(c, u).rgb); float l = dot(v, vec3(.2126, .7152, .0722)); v = max(vec3(0.), mix(vec3(l), v, sat)); v = mix(v * 12.92, 1.055 * pow(v, vec3(1. / 2.4)) - .055, step(.0031308, v)); gl_FragColor = vec4(v, 1.); }`, { c: { value: null }, ex: { value: 1 }, sat: { value: 1 } });
let A = null, B = null;
export function fondo(ren, scene, camara, W, H, { foco = 5, K = 40, mx = 34, exp = 1, sat = 1.1, brillo = 3 } = {}) {
  if (!A || A.width !== W || A.height !== H) { A?.dispose(); B?.dispose(); A = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); B = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); }
  const tm = ren.toneMapping; ren.toneMapping = THREE.NoToneMapping; ren.setRenderTarget(A); ren.setClearColor(0, 1); ren.clear(); ren.render(scene, camara);
  const s = Math.max(W, H) / 1280; Object.assign(DOF.uniforms.n, { value: camara.near }); DOF.uniforms.f.value = camara.far; DOF.uniforms.c.value = A.texture; DOF.uniforms.z.value = A.depthTexture; DOF.uniforms.foco.value = foco; DOF.uniforms.K.value = K * s; DOF.uniforms.mx.value = mx * s; DOF.uniforms.brillo.value = brillo; DOF.uniforms.px.value.set(1 / W, 1 / H); quad.material = DOF; ren.setRenderTarget(B); ren.render(esc, cam);
  FIN.uniforms.c.value = B.texture; FIN.uniforms.ex.value = exp; FIN.uniforms.sat.value = sat; quad.material = FIN; ren.setRenderTarget(null); ren.setSize(W, H, false); ren.render(esc, cam); ren.toneMapping = tm; }
