// Shared GLSL helpers. Everything is hash-based (no textures, no Math.random):
// identical inputs give identical pixels on every run and in any frame order.
export const GLSL_COMMON = /* glsl */ `
// PCG-style integer hash -> [0,1)
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
uint hash3u(uvec3 v){ return pcg(v.x ^ pcg(v.y ^ pcg(v.z))); }
float h1(ivec3 v){ return float(hash3u(uvec3(v)) & 0x00FFFFFFu) / 16777216.0; }
vec2 grad2(ivec2 c, int seed){
  float a = h1(ivec3(c, seed)) * 6.28318530718;
  return vec2(cos(a), sin(a));
}
// 2D gradient noise, roughly in [-0.7, 0.7]
float gnoise(vec2 p, int seed){
  vec2 i = floor(p); vec2 f = p - i;
  vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  ivec2 c = ivec2(i);
  float a = dot(grad2(c, seed), f);
  float b = dot(grad2(c+ivec2(1,0), seed), f-vec2(1.0,0.0));
  float d = dot(grad2(c+ivec2(0,1), seed), f-vec2(0.0,1.0));
  float e = dot(grad2(c+ivec2(1,1), seed), f-vec2(1.0,1.0));
  return mix(mix(a,b,u.x), mix(d,e,u.x), u.y);
}
float fbm(vec2 p, int seed, int oct){
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for(int i=0;i<6;i++){ if(i>=oct) break; s += a*gnoise(p, seed+i*17); p = r*p*2.03 + 11.7; a *= 0.5; }
  return s;
}
vec3 toLinear(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c){ c = max(c, 0.0); return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
// Triangular-PDF dither in [-1,1] LSB, keyed on output pixel and frame
float tdither(vec2 px, int frame){
  uvec3 k = uvec3(uint(px.x), uint(px.y), uint(frame));
  float a = float(hash3u(k) & 0xFFFFu)/65536.0;
  float b = float(hash3u(k + uvec3(7919u, 104729u, 31u)) & 0xFFFFu)/65536.0;
  return a + b - 1.0;
}
`;
