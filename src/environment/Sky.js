import * as THREE from 'three';

/**
 * Night sky dome. Root cause of the old "dark layer glued to the camera": the scene had only a flat scene.background colour (screen-space, so it can
 * never move when the camera turns) that differed from the fog colour, with a 400 m ground plane running past the 260 m far plane.
 * This dome is a real world-space object: a big inward-facing sphere that follows the camera POSITION only (never its rotation), is drawn first
 * with depth test/write off and fog off, so it behaves like an infinitely distant sky. The fog colour is driven from the horizon colour so the
 * ground, trees and distant buildings melt into the sky without a visible seam.
 * Night progress (0 = 10 PM .. 1 = dawn-ish) lowers the moon glow, thickens cloud cover and slowly dims stars behind the clouds.
 */
const VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;
const FRAG = `
varying vec3 vDir; uniform vec3 uMoon; uniform float uNight; uniform float uTime; uniform float uCloud; uniform vec3 uHorizon; uniform vec3 uZenith;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  float t = pow(clamp(h,0.0,1.0), 0.55);
  vec3 col = mix(uHorizon, uZenith, t);
  if (h < 0.0) col = uHorizon * 0.8;                       // below the horizon: ground fog colour, never a black hole
  // stars: cell hash on the direction, only well above the horizon, dimmed by cloud cover
  vec2 sp = vec2(atan(d.z,d.x)*60.0, h*120.0); vec2 c = floor(sp); float r = h21(c);
  float star = step(0.985, r) * step(length(fract(sp)-0.5), 0.17) * smoothstep(0.08, 0.35, h);
  star *= 0.55 + 0.45*sin(uTime*1.7 + r*60.0);
  // clouds: slow drifting fbm on a plane projection, lit faintly by the moon side
  vec2 cp = d.xz / (h + 0.55) * 0.9 + vec2(uTime*0.004, uTime*0.0015);
  float cl = smoothstep(0.42 - uCloud*0.25, 0.85, fbm(cp*1.6)) * smoothstep(0.06, 0.4, h) * (0.35 + 0.6*uCloud);
  col += star * (1.0 - cl) * 0.9;
  // moon halo (the moon disc itself is a mesh at the same direction)
  float md = max(dot(d, normalize(uMoon)), 0.0);
  float halo = pow(md, 90.0)*0.55 + pow(md, 8.0)*0.07; col += vec3(0.55,0.64,0.80) * halo * (1.0 - uNight*0.55) * (1.0 - cl*0.6);
  vec3 cloudCol = mix(uHorizon*1.25, vec3(0.16,0.19,0.25), 0.5) + vec3(0.12,0.15,0.2) * pow(md, 4.0) * (1.0 - uNight*0.5);
  col = mix(col, cloudCol, cl);
  // thin pale band right at the horizon so the transition to fog reads naturally
  col += uHorizon * 0.25 * exp(-abs(h)*18.0);
  gl_FragColor = vec4(col, 1.0);
}`;

export class Sky {
  constructor(game, scene) {
    this.game = game; this.scene = scene; this.night = 0; this.cloud = 0.25;
    this.horizon = new THREE.Color(0x0e1521); this.zenith = new THREE.Color(0x020409);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, transparent: false,
      uniforms: { uMoon: { value: new THREE.Vector3(-90, 95, -120) }, uNight: { value: 0 }, uTime: { value: 0 }, uCloud: { value: 0.25 }, uHorizon: { value: this.horizon }, uZenith: { value: this.zenith } }
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), this.mat); this.mesh.renderOrder = -1000; this.mesh.frustumCulled = false; this.mesh.name = 'sky';
    scene.add(this.mesh); scene.background = null;
    if (scene.fog) scene.fog.color.copy(this.horizon);
  }
  /** night 0..1 from the authoritative story clock; cloud 0..1 (weather level adds to it). */
  setNight(n) { this.night = THREE.MathUtils.clamp(n, 0, 1); }
  update(dt, t) {
    const cam = this.game.renderer.camera; this.mesh.position.copy(cam.getWorldPosition(this._v ||= new THREE.Vector3()));
    const rain = this.game.world?.weather?.level ?? 0; const target = Math.min(1, 0.2 + this.night * 0.35 + rain * 0.55);
    this.cloud += (target - this.cloud) * Math.min(1, dt * 0.5);
    const u = this.mat.uniforms; u.uTime.value = t; u.uCloud.value = this.cloud; u.uNight.value = this.night;
    // darker, slightly warmer-grey horizon as the night deepens / weather thickens
    this.horizon.setRGB(0.055 - this.night * 0.012 + rain * 0.006, 0.08 - this.night * 0.018 + rain * 0.006, 0.12 - this.night * 0.028 + rain * 0.008);
    this.zenith.setRGB(0.007, 0.012, 0.025 - this.night * 0.006);
    if (this.scene.fog) this.scene.fog.density = 0.017 + this.night * 0.004 + rain * 0.003;
    if (this.scene.fog) this.scene.fog.color.copy(this.horizon).multiplyScalar(0.9);
  }
}
