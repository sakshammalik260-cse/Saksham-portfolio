// ShaderMaterial supplies matrices and the position attribute. No textures or per-frame buffers.
export const portraitVertexShader = /* glsl */ `
attribute vec3 aTarget;
attribute vec2 aTone;
attribute float aSize;
attribute float aSeed;
uniform float uTime;
uniform float uAssembly;
uniform float uMorph;
uniform float uFrom;
uniform float uTo;
uniform vec2 uPointer;
uniform float uInteraction;
uniform float uRadius;
uniform float uRepulsion;
uniform float uPointSize;
uniform float uDpr;
uniform float uIdle;
varying vec2 vTone;

vec3 targetPosition(vec3 raw, float kind, float eased) {
  if (kind < 0.5) return mix(aTarget, raw, eased);
  if (kind < 1.5) {
    vec3 p = raw * vec3(0.42, 0.42, 0.3);
    p.xy += vec2(sin(uTime * 0.22 + aSeed * 12.0), cos(uTime * 0.18 + aSeed * 9.0)) * 0.035;
    return p;
  }
  if (kind < 2.5) {
    float rotation = sin(uTime * 0.12) * 0.18;
    raw.xz = mat2(cos(rotation), -sin(rotation), sin(rotation), cos(rotation)) * raw.xz;
    return raw;
  }
  if (kind > 3.5 && kind < 4.5) raw.y += sin(raw.x * 3.0 + uTime * 0.5 + raw.z * 2.0) * 0.09;
  return raw;
}
void main() {
  float delay = aSeed * 0.18;
  float progress = clamp((uAssembly - delay) / (1.0 - delay), 0.0, 1.0);
  float eased = 1.0 - pow(1.0 - progress, 3.0);
  vec3 p;
  if (uMorph <= 0.0) p = mix(aTarget, position, eased);
  else p = mix(targetPosition(position, uFrom, eased), targetPosition(aTarget, uTo, eased), smoothstep(0.0, 1.0, uMorph - uFrom));
  float hero = 1.0 - smoothstep(0.0, 1.0, uMorph);
  if (hero > 0.0 && uInteraction > 0.0) {
  vec2 delta = p.xy - uPointer;
  float distance = length(delta);
  float falloff = (1.0 - smoothstep(0.0, uRadius, distance));
  vec2 direction = distance > 0.0001 ? delta / distance : vec2(cos(aSeed * 6.283), sin(aSeed * 6.283));
  p.xy += direction * falloff * uRepulsion * uInteraction * eased * hero;
  p.z += falloff * uRepulsion * 0.2 * uInteraction * hero;
  }
  p.xy += vec2(sin(uTime * 0.45 + aSeed * 30.0), cos(uTime * 0.35 + aSeed * 20.0)) * uIdle * eased;
  if (uMorph <= 0.0) {
    // Original portrait path: do not evaluate unrelated target opacity fields.
    vTone = vec2(aTone.x, aTone.y * smoothstep(0.0, 0.35, progress));
  } else {
    float atmosphere = smoothstep(2.0, 3.0, uMorph) * (1.0 - smoothstep(3.0, 4.0, uMorph));
    float stageOpacity = mix(1.0, 0.12, atmosphere);
    float waveInfluence = smoothstep(3.0, 4.0, uMorph) * (1.0 - smoothstep(4.0, 5.0, uMorph));
    float edgeOpacity = 1.0;
    if (waveInfluence > 0.0) edgeOpacity *= mix(1.0, 1.0 - smoothstep(0.68, 0.95, abs(uFrom > 3.5 ? position.x : aTarget.x)), waveInfluence);
    if (atmosphere > 0.0) edgeOpacity *= mix(1.0, (1.0 - smoothstep(0.7, 0.95, abs(uFrom > 2.5 ? position.x : aTarget.x))) * (1.0 - smoothstep(0.6, 0.85, abs(uFrom > 2.5 ? position.y : aTarget.y))), atmosphere);
    float otherOpacity = mix(0.38, 0.2, smoothstep(4.0, 5.0, uMorph));
    vTone = vec2(mix(0.45 + aSeed * 0.35, aTone.x, hero), mix(otherOpacity, aTone.y * smoothstep(0.0, 0.35, progress), hero) * stageOpacity * edgeOpacity);
  }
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
