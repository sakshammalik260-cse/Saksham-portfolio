// ShaderMaterial supplies matrices and the position attribute. No textures or per-frame buffers.
export const portraitVertexShader = /* glsl */ `
attribute vec3 aDispersed;
attribute vec2 aTone;
attribute float aSize;
attribute float aSeed;
uniform float uTime;
uniform float uAssembly;
uniform vec2 uPointer;
uniform float uInteraction;
uniform float uRadius;
uniform float uRepulsion;
uniform float uPointSize;
uniform float uDpr;
uniform float uIdle;
varying vec2 vTone;

void main() {
  float delay = aSeed * 0.18;
  float progress = clamp((uAssembly - delay) / (1.0 - delay), 0.0, 1.0);
  float eased = 1.0 - pow(1.0 - progress, 3.0);
  vec3 p = mix(aDispersed, position, eased);
  vec2 delta = p.xy - uPointer;
  float distance = length(delta);
  float falloff = (1.0 - smoothstep(0.0, uRadius, distance));
  vec2 direction = distance > 0.0001 ? delta / distance : vec2(cos(aSeed * 6.283), sin(aSeed * 6.283));
  p.xy += direction * falloff * uRepulsion * uInteraction * eased;
  p.z += falloff * uRepulsion * 0.2 * uInteraction;
  p.xy += vec2(sin(uTime * 0.45 + aSeed * 30.0), cos(uTime * 0.35 + aSeed * 20.0)) * uIdle * eased;
  vTone = vec2(aTone.x, aTone.y * smoothstep(0.0, 0.35, progress));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPointSize * aSize * uDpr;
}
`;

export const portraitFragmentShader = /* glsl */ `
uniform float uOpacity;
varying vec2 vTone;
void main() {
  float r = length(gl_PointCoord - vec2(0.5));
  if (r > 0.5) discard;
  float coverage = 1.0 - smoothstep(0.24, 0.5, r);
  float opacity = (0.12 + pow(vTone.x, 0.95) * 0.8) * vTone.y * coverage * uOpacity;
  vec3 color = mix(vec3(0.753), vec3(0.961), vTone.x);
  gl_FragColor = vec4(color, opacity);
}
`;
