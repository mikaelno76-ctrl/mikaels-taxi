// ============================================================================
// SHADERS.JS – Egna GLSL-shaders: fönsterljus, vatten, himmel, vägar, snö
// Alla delar samma ljus-uniforms (sol, himmel, dimma, natt, snö, strålkastare)
// ============================================================================
(function () {
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const C3 = (r, g, b) => new THREE.Color(r, g, b);

    const uniforms = {
        uSunDir: { value: V3(0.5, 0.6, 0.3).normalize() },
        uSunCol: { value: C3(1, 0.95, 0.85) },
        uSkyAmb: { value: C3(0.5, 0.58, 0.7) },
        uGndAmb: { value: C3(0.3, 0.3, 0.3) },
        uFogCol: { value: C3(0.7, 0.8, 0.9) },
        uFogNear: { value: 300 },
        uFogFar: { value: 1500 },
        uNight: { value: 0 },
        uSnow: { value: 0 },
        uTime: { value: 0 },
        uWet: { value: 0 },
        uHeadPos: { value: V3(0, 0, 0) },
        uHeadDir: { value: V3(1, 0, 0) },
        uHeadOn: { value: 0 },
        uSkyTop: { value: C3(0.2, 0.4, 0.8) },
        uSkyHor: { value: C3(0.7, 0.8, 0.9) },
        uMapW: { value: 3600 },
        uMapH: { value: 3000 }
    };

    // Höjdkartan (se terrain.js): två byte per ruta, centimeter + 32768
    const TERR = /* glsl */ `
uniform sampler2D uTerr; uniform vec4 uTerrBox; uniform vec2 uTerrSize; uniform float uTerrOn;
float tTex(vec2 c){ vec4 t = texture2D(uTerr, (c + 0.5) / uTerrSize); return (floor(t.r * 255.0 + 0.5) + floor(t.g * 255.0 + 0.5) * 256.0 - 32768.0) * 0.01; }
float terrH(vec2 p){
  if (uTerrOn < 0.5) return 0.0;
  vec2 g = clamp((p - uTerrBox.xy) / uTerrBox.z, vec2(0.0), uTerrSize - 1.0001);
  vec2 i = floor(g), f = g - i;
  return mix(mix(tTex(i), tTex(i + vec2(1.0, 0.0)), f.x), mix(tTex(i + vec2(0.0, 1.0)), tTex(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

    const COMMON = /* glsl */ `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyAmb; uniform vec3 uGndAmb;
uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar;
uniform float uNight; uniform float uSnow; uniform float uTime; uniform float uWet;
uniform vec3 uHeadPos; uniform vec3 uHeadDir; uniform float uHeadOn;
uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform float uMapW; uniform float uMapH;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1.0,0.0)), u.x), mix(hash12(i+vec2(0.0,1.0)), hash12(i+vec2(1.0,1.0)), u.x), u.y); }
vec3 headlight(vec3 n, vec3 wp){
  vec3 L = wp - uHeadPos; float d = length(L); vec3 Ld = L / max(d, 0.001);
  float cone = smoothstep(0.80, 0.96, dot(Ld, uHeadDir));
  float att = cone * clamp(1.0 - d / 80.0, 0.0, 1.0); att *= att;
  float lam = max(dot(n, -Ld), 0.0);
  return vec3(1.0, 0.95, 0.85) * att * lam * uHeadOn * 3.2;
}
vec3 shade(vec3 albedo, vec3 n, vec3 wp){
  float d = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uGndAmb, uSkyAmb, n.y * 0.5 + 0.5);
  return albedo * (amb + uSunCol * d + headlight(n, wp));
}
vec3 fogit(vec3 c, vec3 wp){ float f = smoothstep(uFogNear, uFogFar, distance(wp, cameraPosition)); return mix(c, uFogCol, f); }
`;

    // ---------------- Byggnader (instansierade lådor med procedurella fönster) ----------------
    const BUILD_V = TERR + /* glsl */ `
attribute vec3 aCol; attribute vec3 aRoof; attribute vec4 aInfo;
varying vec3 vWP; varying vec3 vN; varying vec3 vCol; varying vec3 vRoof; varying vec4 vInfo; varying float vU; varying vec4 vWin;
void main(){
  vU = -1.0e6; vWin = vec4(0.0);
  mat4 m = modelMatrix * instanceMatrix;
  vec4 wp = m * vec4(position, 1.0);
  vec3 s = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  float dh = terrH((m * vec4(0.0, 0.0, 0.0, 1.0)).xz);
  wp.y += dh;
  if (uTerrOn > 0.5 && position.y < 0.001 && aInfo.w < 3.25) wp.y -= 6.0;   // grund ner i slänten
  vWP = wp.xyz; vN = normalize(mat3(m) * (normal / (s*s)));
  vCol = aCol; vRoof = aRoof; vInfo = aInfo; vInfo.y += dh;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    // Riktiga hus (fotavtryck): väggarna har en egen koordinat längs fasaden (aU)
    const FOOT_V = TERR + /* glsl */ `
attribute vec3 aCol; attribute vec3 aRoof; attribute vec4 aInfo; attribute float aU; attribute vec2 aC; attribute vec4 aWin;
varying vec3 vWP; varying vec3 vN; varying vec3 vCol; varying vec3 vRoof; varying vec4 vInfo; varying float vU; varying vec4 vWin;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float dh = terrH(aC);
  wp.y += dh;
  if (uTerrOn > 0.5 && position.y < aInfo.y + 0.01) wp.y -= 6.0;
  vWP = wp.xyz; vN = normal; vCol = aCol; vRoof = aRoof; vInfo = aInfo; vInfo.y += dh; vU = aU; vWin = aWin;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    const BUILD_F = COMMON + /* glsl */ `
varying vec3 vWP; varying vec3 vN; varying vec3 vCol; varying vec3 vRoof; varying vec4 vInfo; varying float vU; varying vec4 vWin;
void main(){
  vec3 n = normalize(vN);
  float seed = vInfo.x, baseY = vInfo.y, H = vInfo.z, style = vInfo.w;
  float y = vWP.y - baseY;
  vec3 col; vec3 emis = vec3(0.0);
  if (n.y > 0.45) {
    col = vRoof * (0.86 + 0.14 * hash12(floor(vWP.xz * 0.5)));
    col = mix(col, vec3(0.93, 0.95, 0.99), uSnow * 0.93);
  } else if (style > 2.5) {
    col = vCol * 0.92;
  } else {
    bool modern = style > 0.5 && style < 1.5;
    float h = vU > -1.0e5 ? vU : (abs(n.x) > 0.5 ? vWP.z : vWP.x);
    float fh = vWin.x > 0.0 ? vWin.x : (modern ? 3.7 : 3.3);          // våningshöjd, avläst från bilderna om den finns
    float fy = y / fh; float fl = floor(fy); float fyf = fract(fy);
    float cw = vWin.y > 0.0 ? vWin.y : (modern ? 1.9 : 3.0);
    float fx = h / cw; float cl = floor(fx); float fxf = fract(fx);
    float ww = vWin.z > 0.0 ? vWin.z : (modern ? 0.9 : (style > 1.5 ? 0.40 : 0.50));
    float wh0 = modern ? 0.12 : 0.30, wh1 = modern ? 0.92 : 0.86;
    if (vWin.w > 0.0) { wh0 = 0.55 - vWin.w * 0.5; wh1 = wh0 + vWin.w; }
    float win = step(0.5 - ww * 0.5, fxf) * step(fxf, 0.5 + ww * 0.5) * step(wh0, fyf) * step(fyf, wh1);
    float topFloors = floor((H - 0.6) / fh);
    win *= step(1.0, fl) * step(fl, topFloors - 1.0);
    col = vCol;
    col *= 1.0 - 0.08 * step(0.93, fyf) * (modern ? 0.0 : 1.0);
    col *= mix(0.74, 1.0, step(1.0, fl));
    float r = hash12(vec2(cl * 1.7 + seed * 91.0, fl * 3.1 + seed * 17.0));
    vec3 glass = mix(vec3(0.09, 0.11, 0.15), uSkyAmb * 0.9 + vec3(0.04), 0.3 + 0.4 * r);
    if (modern) glass = mix(glass, uSkyHor * 0.55 + vec3(0.05, 0.08, 0.1), 0.45);
    col = mix(col, glass, win);
    float lit = step(0.5 - 0.1 * uNight, r) * uNight;
    vec3 lc = mix(vec3(1.0, 0.72, 0.40), vec3(0.72, 0.84, 1.0), step(0.84, fract(r * 13.7)));
    lc *= 0.7 + 0.55 * fract(r * 31.3);
    emis += win * lit * lc * 1.1;
    float shop = (1.0 - step(1.0, fl)) * step(0.1, fxf) * step(fxf, 0.9) * step(0.12, fyf) * step(fyf, 0.8)
               * step(0.4, hash12(vec2(cl, seed * 13.0))) * (style > 1.5 ? 0.0 : 1.0);
    col = mix(col, vec3(0.1, 0.12, 0.14), shop * 0.85);
    emis += shop * (0.25 + 0.75 * uNight) * mix(vec3(1.0, 0.8, 0.5), vec3(0.55, 0.9, 1.0), step(0.7, hash12(vec2(cl * 3.0, seed)))) * 0.85;
  }
  vec3 c = shade(col, n, vWP) * mix(0.62, 1.0, smoothstep(0.0, 5.0, y)) + emis;
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Mark (kajer, trottoarer, parker) ----------------
    const GROUND_V = TERR + /* glsl */ `
attribute vec3 aAlb; attribute float aKind; attribute float aSink;
varying vec3 vWP; varying vec3 vN; varying vec3 vAlb; varying float vKind;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y += terrH(wp.xz) - aSink;
  vWP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vAlb = aAlb; vKind = aKind;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    const GROUND_F = COMMON + /* glsl */ `
varying vec3 vWP; varying vec3 vN; varying vec3 vAlb; varying float vKind;
void main(){
  vec3 n = normalize(vN);
  vec3 col = vAlb;
  if (n.y < 0.5) {
    float h = abs(n.x) > 0.5 ? vWP.z : vWP.x;
    float row = floor(vWP.y / 0.7); float off = mod(row, 2.0) * 0.6;
    float bx = fract((h + off) / 1.2); float by = fract(vWP.y / 0.7);
    col = vec3(0.44, 0.43, 0.42) * (0.82 + 0.18 * hash12(vec2(floor((h + off) / 1.2), row)));
    col *= 1.0 - 0.28 * clamp(step(0.95, bx) + step(0.92, by), 0.0, 1.0);
    col *= mix(0.45, 1.0, smoothstep(0.2, 1.3, vWP.y));
  } else {
    float k = vKind;
    bool outside = vWP.x < 0.0 || vWP.z < 0.0 || vWP.x > uMapW || vWP.z > uMapH;
    if (outside && k < 0.5) { k = 2.0; col = vec3(0.30, 0.40, 0.25); }
    if (k < 0.5) {
      col *= 0.9 + 0.1 * hash12(floor(vWP.xz * 0.8));
      col = mix(col, vec3(0.84, 0.86, 0.9), uSnow * 0.75);
    } else {
      float nz = noise2(vWP.xz * 0.06) * 0.6 + noise2(vWP.xz * 0.45) * 0.4;
      col *= 0.72 + 0.55 * nz;
      col = mix(col, vec3(0.9, 0.92, 0.96) * (0.9 + 0.1 * nz), uSnow * 0.95);
    }
  }
  vec3 c = shade(col, n, vWP);
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Mark med backar: färgen per 4 m-ruta från en textur ----------------
    const TGROUND_F = COMMON + /* glsl */ `
uniform sampler2D uCells; uniform vec2 uCellsSize; uniform vec3 uOutside; uniform float uOutsideK;
varying vec3 vWP; varying vec3 vN; varying vec3 vAlb; varying float vKind;
void main(){
  vec3 n = normalize(vN);
  vec4 t = texture2D(uCells, vWP.xz / (uCellsSize * 4.0));
  vec3 col = t.rgb; float k = t.a * 2.0;
  bool outside = vWP.x < 0.0 || vWP.z < 0.0 || vWP.x > uMapW || vWP.z > uMapH;
  if (outside) { col = uOutside; k = uOutsideK; }
  if (n.y < 0.5) {   // kajkant / strandkant
    float hh = abs(n.x) > 0.5 ? vWP.z : vWP.x;
    col = (uOutsideK > 1.0 ? vec3(0.36, 0.30, 0.23) : vec3(0.42, 0.40, 0.37)) * (0.85 + 0.15 * hash12(floor(vec2(hh * 0.8, vWP.y * 2.0))));
    k = 0.0;
  }
  if (k < 0.5) {
    col *= 0.9 + 0.1 * hash12(floor(vWP.xz * 0.8));
    col = mix(col, vec3(0.84, 0.86, 0.9), uSnow * 0.75);
  } else {
    float nz = noise2(vWP.xz * 0.06) * 0.6 + noise2(vWP.xz * 0.45) * 0.4;
    col *= 0.74 + 0.5 * nz;
    col = mix(col, vec3(0.9, 0.92, 0.96) * (0.9 + 0.1 * nz), uSnow * 0.95);
  }
  vec3 c = shade(col, n, vWP);
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Vägar ----------------
    const ROAD_V = TERR + /* glsl */ `
attribute vec3 aJ;
varying vec3 vWP; varying vec2 vUv; varying vec3 vJ;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y += terrH(wp.xz);
  vWP = wp.xyz; vUv = uv; vJ = aJ;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    const ROAD_F = COMMON + /* glsl */ `
varying vec3 vWP; varying vec2 vUv; varying vec3 vJ;
void main(){
  float x = vUv.x, v = vUv.y, hw = vJ.z, ax = abs(x);
  float jd = vJ.x, R = vJ.y;
  vec3 col = vec3(0.17, 0.18, 0.20) * (0.9 + 0.1 * hash12(floor(vWP.xz * 1.5)));
  col *= 0.92 + 0.1 * noise2(vWP.xz * 0.05);
  float inJ = 1.0 - step(R, jd);
  float mark = step(hw - 0.75, ax) * step(ax, hw - 0.45);
  if (hw > 6.4) mark += step(ax, 0.13) * step(fract(v / 9.0), 0.42);
  if (hw >= 9.9) mark += step(abs(ax - hw * 0.5), 0.11) * step(fract(v / 6.0), 0.5);
  mark = clamp(mark, 0.0, 1.0) * (1.0 - inJ);
  float zebra = step(R + 0.8, jd) * step(jd, R + 4.4) * step(fract(x / 1.1), 0.5) * step(ax, hw - 0.9);
  float stopl = step(R + 4.9, jd) * step(jd, R + 5.4) * step(0.15, x) * step(x, hw - 0.9) * step(5.0, hw);
  col = mix(col, vec3(0.86), mark * 0.85);
  col = mix(col, vec3(0.88), clamp(zebra + stopl, 0.0, 1.0) * 0.9);
  col = mix(col, vec3(0.5), step(hw - 0.3, ax));
  float slush = uSnow * (smoothstep(hw - 3.8, hw - 0.4, ax) * 0.85 + 0.35 * smoothstep(1.2, 0.0, abs(ax - hw * 0.5) - 0.6) * (1.0 - smoothstep(2.0, 3.0, abs(ax - hw * 0.5))));
  slush *= 0.75 + 0.25 * noise2(vWP.xz * 0.4);
  col = mix(col, vec3(0.80, 0.83, 0.88), clamp(slush, 0.0, 0.85));
  vec3 c = shade(col, vec3(0.0, 1.0, 0.0), vWP);
  float along = exp(-pow((fract(v / 40.0) - 0.5) * 40.0 / 9.0, 2.0));
  float across = exp(-pow((ax - hw) / 7.0, 2.0)) * 0.8 + 0.2;
  c += col * vec3(1.0, 0.82, 0.58) * along * across * uNight * 2.3;
  c += vec3(1.0, 0.8, 0.55) * along * across * uNight * 0.05;
  float wet = max(uWet, uNight * 0.35);
  c += vec3(1.0, 0.85, 0.6) * pow(along, 4.0) * across * wet * 0.12;
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Vatten ----------------
    const WATER_V = TERR + /* glsl */ `
varying vec3 vWP;
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); wp.y += terrH(wp.xz); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
    const WATER_F = COMMON + /* glsl */ `
uniform sampler2D uWD; uniform vec2 uWDSize; uniform float uHasWD;
varying vec3 vWP;
void main(){
  vec2 p = vWP.xz; float t = uTime;
  vec2 g = vec2(cos(p.x * 0.06 + t * 0.9), cos(p.y * 0.05 + t * 0.7)) * 0.35;
  g += vec2(cos(p.x * 0.17 - p.y * 0.11 + t * 1.6), cos(p.y * 0.19 + p.x * 0.07 + t * 1.3)) * 0.22;
  g += vec2(noise2(p * 0.32 + t * 0.4) - 0.5, noise2(p * 0.3 - t * 0.37) - 0.5) * 0.6;
  g += vec2(noise2(p * 1.1 + t * 0.9) - 0.5, noise2(p * 1.0 - t * 0.8) - 0.5) * 0.35;
  vec3 n = normalize(vec3(g.x * 0.2, 1.0, g.y * 0.2));
  float dist = distance(vWP, cameraPosition);
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(250.0, 1100.0, dist)));
  vec3 V = normalize(cameraPosition - vWP);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  // avstånd från stranden i meter (0 vid land)
  float sd = 20.0;
  if (uHasWD > 0.5) sd = texture2D(uWD, p / (uWDSize * 4.0)).r * 255.0 / 20.0 * 4.0;
  // grunt vatten är turkost, djupt är mörkt blått
  vec3 shallow = mix(vec3(0.10, 0.36, 0.40), vec3(0.035, 0.10, 0.15), uNight);
  vec3 deep = mix(vec3(0.02, 0.15, 0.30), vec3(0.012, 0.045, 0.10), uNight);
  vec3 body = mix(shallow, deep, smoothstep(1.0, 16.0, sd));
  body *= 0.86 + 0.28 * noise2(p * vec2(0.25, 0.7) + vec2(t * 0.2, -t * 0.1));
  vec3 refl = mix(uSkyHor, uSkyTop, 0.35);
  vec3 col = mix(body + uSkyAmb * 0.1, refl, 0.16 + 0.58 * fres);
  vec3 Rf = reflect(-V, n);
  float spec = pow(max(dot(Rf, uSunDir), 0.0), 120.0);
  col += uSunCol * spec * 1.8;
  // glitter av solen i krusningarna
  float sp2 = pow(max(dot(Rf, uSunDir), 0.0), 18.0) * smoothstep(0.55, 0.8, noise2(p * 0.9 + t * 0.7));
  col += uSunCol * sp2 * 0.35 * (1.0 - uNight);
  // ljusa kamm som drar fram över ytan
  float crest = smoothstep(0.72, 0.9, noise2(p * vec2(0.5, 1.3) + vec2(t * 0.45, t * 0.2)) * 0.6 + noise2(p * 1.7 - t * 0.6) * 0.4);
  col += mix(vec3(0.55, 0.65, 0.7), uSkyHor, 0.4) * crest * 0.16 * (1.0 - uNight * 0.7);
  // skumkant mot stranden
  float shore = 1.0 - smoothstep(0.4, 4.5, sd);
  float foam = shore * smoothstep(0.25, 0.7, noise2(p * 0.9 + vec2(t * 0.3, t * 0.2)) * 0.7 + 0.3 * sin(sd * 3.0 - t * 1.5));
  float ring = pow(sin(sd * 1.4 - t * 0.9) * 0.5 + 0.5, 6.0) * (1.0 - smoothstep(2.0, 9.0, sd)) * 0.3;
  col = mix(col, vec3(0.86, 0.9, 0.92) * (0.35 + 0.65 * (1.0 - uNight)), clamp(foam * 0.85 + ring * 0.5, 0.0, 0.9));
  float gl = step(0.96, noise2(p * vec2(0.6, 2.2) + vec2(t * 0.25, -t * 0.15)));
  col += uNight * gl * vec3(1.0, 0.78, 0.45) * 0.9;
  // natten: svagt ljus från himlen så att vattnet skiljer sig från mörk mark
  col += uNight * vec3(0.04, 0.09, 0.16) * (0.6 + fres);
  col += headlight(n, vWP) * 0.12;
  col = mix(col, vec3(0.75, 0.8, 0.86), uSnow * 0.08);
  gl_FragColor = vec4(fogit(col, vWP), 1.0);
}`;

    // ---------------- Himmel ----------------
    const SKY_V = /* glsl */ `
varying vec3 vDir;
void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
    const SKY_F = /* glsl */ `
uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform float uOvercast; uniform float uTime;
varying vec3 vDir;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uSkyHor, uSkyTop, pow(h, 0.5));
  if (d.y < 0.0) col = uSkyHor * 0.92;
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(sd, 900.0) * 6.0 + pow(sd, 12.0) * 0.4) * (1.0 - uOvercast);
  vec3 moonDir = normalize(vec3(-0.4, 0.55, -0.6));
  float md = max(dot(d, moonDir), 0.0);
  col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.9993, 0.9996, md) * 1.2 + pow(md, 40.0) * 0.12) * uNight * (1.0 - uOvercast);
  vec3 sp = floor(d * 380.0);
  float st = step(0.9982, h3(sp)) * uNight * smoothstep(0.02, 0.25, d.y) * (1.0 - uOvercast);
  st *= 0.6 + 0.4 * sin(uTime * 3.0 + h3(sp + 3.0) * 30.0);
  col += st;
  gl_FragColor = vec4(col, 1.0);
}`;

    // ---------------- Träd (instansierade, vajar i vinden) ----------------
    const TREE_V = TERR + /* glsl */ `
uniform float uTime; uniform float uIsTrunk;
varying vec3 vWP; varying vec3 vN; varying vec3 vCol;
void main(){
  mat4 m = modelMatrix * instanceMatrix;
  vec3 pos = position;
  vec4 o = m * vec4(0.0, 0.0, 0.0, 1.0);
  float sway = max(pos.y, 0.0) * 0.035 * (1.0 - uIsTrunk);
  pos.x += sin(uTime * 1.4 + o.x * 0.05 + o.z * 0.03) * sway;
  pos.z += cos(uTime * 1.1 + o.z * 0.04) * sway * 0.6;
  vec4 wp = m * vec4(pos, 1.0);
  wp.y += terrH(o.xz);
  vec3 s = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
  vN = normalize(mat3(m) * (normal / (s * s)));
  vWP = wp.xyz;
#ifdef USE_INSTANCING_COLOR
  vCol = instanceColor;
#else
  vCol = vec3(0.3, 0.45, 0.25);
#endif
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    const TREE_F = COMMON + /* glsl */ `
uniform float uIsTrunk; uniform float uBare;
varying vec3 vWP; varying vec3 vN; varying vec3 vCol;
void main(){
  vec3 n = normalize(vN);
  vec3 col = vCol * (0.85 + 0.3 * hash12(floor(vWP.xz * 1.5 + vWP.y)));
  if (uBare > 0.5) {
    float tw = hash12(floor(vWP.xz * 4.0 + vWP.y * 3.0));
    float tw2 = hash12(floor(vWP.zx * 9.0 - vWP.y * 7.0));
    col *= mix(0.45, 1.15, step(0.45, tw)) * mix(0.7, 1.0, tw2);
  }
  float snowy = uSnow * smoothstep(0.05, 0.6, n.y) * (1.0 - uIsTrunk);
  col = mix(col, vec3(0.92, 0.94, 0.98), snowy * 0.88);
  vec3 c = shade(col, n, vWP);
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Kala vinterträd (korsade plan med grentextur) ----------------
    const BARE_V = TERR + /* glsl */ `
uniform float uTime;
varying vec3 vWP; varying vec2 vUv; varying vec3 vCol;
void main(){
  mat4 m = modelMatrix * instanceMatrix;
  vec3 pos = position;
  vec4 o = m * vec4(0.0, 0.0, 0.0, 1.0);
  float sway = max(pos.y - 3.0, 0.0) * 0.02;
  pos.x += sin(uTime * 1.3 + o.x * 0.05 + o.z * 0.03) * sway;
  vec4 wp = m * vec4(pos, 1.0);
  wp.y += terrH(o.xz);
  vWP = wp.xyz; vUv = uv;
#ifdef USE_INSTANCING_COLOR
  vCol = instanceColor;
#else
  vCol = vec3(1.0);
#endif
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
    const BARE_F = COMMON + /* glsl */ `
uniform sampler2D uMap;
varying vec3 vWP; varying vec2 vUv; varying vec3 vCol;
void main(){
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.5) discard;
  vec3 col = t.rgb * mix(vec3(1.0), vCol, 0.5);
  vec3 c = col * (uSkyAmb * 0.9 + uGndAmb * 0.3 + uSunCol * 0.55 + headlight(vec3(0.0, 0.0, 1.0), vWP) * 0.6);
  gl_FragColor = vec4(fogit(c, vWP), 1.0);
}`;

    // ---------------- Snö / regn ----------------
    const PRECIP_V = /* glsl */ `
uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform float uSpeed; uniform float uSize; uniform float uRain;
attribute float aRnd;
void main(){
  vec3 p = position * uBox;
  p.y = mod(p.y - uTime * uSpeed * (0.7 + 0.6 * aRnd), uBox.y);
  p.x += sin(uTime * 0.8 + aRnd * 30.0) * 1.6 * (1.0 - uRain);
  p.z += cos(uTime * 0.6 + aRnd * 20.0) * 1.6 * (1.0 - uRain);
  vec3 wp;
  wp.xz = p.xz + uBox.xz * floor((uCam.xz - p.xz) / uBox.xz + 0.5);
  wp.y = uCam.y - uBox.y * 0.5 + p.y;
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_PointSize = min(uSize * (260.0 / max(-mv.z, 1.0)), 9.0);
  gl_Position = projectionMatrix * mv;
}`;
    const PRECIP_F = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; uniform float uRain;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float a = uRain > 0.5 ? (1.0 - smoothstep(0.03, 0.07, abs(c.x))) * (1.0 - smoothstep(0.25, 0.5, abs(c.y))) : 1.0 - smoothstep(0.2, 0.5, length(c));
  gl_FragColor = vec4(uColor, a * uOpacity);
}`;

    // ---------------- GPS-rutt (pilar som flyter framåt) ----------------
    const ROUTE_V = TERR + /* glsl */ `
varying vec2 vUv; varying vec3 vWP;
void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); wp.y += terrH(wp.xz); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
    const ROUTE_F = /* glsl */ `
uniform float uTime; uniform vec3 uColor; uniform vec3 uFogCol; uniform float uFogNear; uniform float uFogFar;
varying vec2 vUv; varying vec3 vWP;
void main(){
  float x = abs(vUv.x - 0.5) * 2.0;
  float v = vUv.y / 6.0 - uTime * 1.6;
  float chev = step(fract(v + x * 0.35), 0.45);
  float edge = 1.0 - smoothstep(0.75, 1.0, x);
  vec3 c = mix(uColor * 0.75, vec3(1.0), chev * 0.55);
  float a = edge * (0.38 + 0.32 * chev);
  float f = smoothstep(uFogNear, uFogFar * 0.8, distance(vWP, cameraPosition));
  gl_FragColor = vec4(c, a * (1.0 - f));
}`;

    const make = (v, f, extra = {}, add = {}) =>
        new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, uniforms, add), vertexShader: v, fragmentShader: f }, extra));

    MT.Shaders = {
        uniforms,
        building: () => make(BUILD_V, BUILD_F),
        footprint: () => make(FOOT_V, BUILD_F),
        ground: () => make(GROUND_V, GROUND_F),
        terrainGround: (cells, w, h, outside, outsideK) => make(GROUND_V, TGROUND_F, {}, { uCells: { value: cells }, uCellsSize: { value: new THREE.Vector2(w, h) }, uOutside: { value: outside }, uOutsideK: { value: outsideK } }),
        TERRAIN_GLSL: TERR,
        road: () => make(ROAD_V, ROAD_F, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
        water: (tex, w, h) => make(WATER_V, WATER_F, {}, { uWD: { value: tex || null }, uWDSize: { value: new THREE.Vector2(w || 1, h || 1) }, uHasWD: { value: tex ? 1 : 0 } }),
        sky: () => make(SKY_V, SKY_F, { side: THREE.BackSide, depthWrite: false, depthTest: false }, { uOvercast: { value: 0 } }),
        tree: (isTrunk, bare) => make(TREE_V, TREE_F, {}, { uIsTrunk: { value: isTrunk ? 1 : 0 }, uBare: { value: bare ? 1 : 0 } }),
        bare: (map) => make(BARE_V, BARE_F, { side: THREE.DoubleSide }, { uMap: { value: map } }),
        precip: () => make(PRECIP_V, PRECIP_F, { transparent: true, depthWrite: false },
            { uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(150, 70, 150) }, uSpeed: { value: 3 }, uSize: { value: 1.2 }, uRain: { value: 0 }, uColor: { value: new THREE.Color(1, 1, 1) }, uOpacity: { value: 0.9 } }),
        route: () => make(ROUTE_V, ROUTE_F, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 },
            { uColor: { value: new THREE.Color(0.2, 0.55, 1.0) } })
    };
})();
