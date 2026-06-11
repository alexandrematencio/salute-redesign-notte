/* ============================================================================
   SALUTE! — Scène héro WebGL (three.js)
   Plan plein-écran avec la devanture nocturne : déplacement liquide ambiant,
   réaction au curseur (RGB-shift), distorsion à la vélocité de scroll, grain
   argentique et vignette chaude. Dégradé gracieux → la <img> reste visible si
   WebGL échoue ou si "prefers-reduced-motion".
   ========================================================================== */
import * as THREE from "three";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.querySelector("[data-hero-canvas]");
const hero = document.querySelector("[data-hero]");
const imgEl = document.querySelector("[data-hero-img]");

function fail() { if (canvas) canvas.style.display = "none"; }

if (!canvas || !hero || REDUCED) {
  fail();
} else {
  try {
    boot();
  } catch (e) {
    console.warn("[hero-gl] désactivé :", e);
    fail();
  }
}

function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;

  const uniforms = {
    uTex:       { value: null },
    uTime:      { value: 0 },
    uRes:       { value: new THREE.Vector2(1, 1) },
    uImageRes:  { value: new THREE.Vector2(1, 1) },
    uMouse:     { value: new THREE.Vector2(0.5, 0.5) },
    uHover:     { value: 0 },
    uVelocity:  { value: 0 },
    uReveal:    { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform float uTime, uHover, uVelocity, uReveal;
      uniform vec2 uRes, uImageRes, uMouse;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      // UV "cover" — l'image remplit l'écran sans déformation
      vec2 coverUv(vec2 uv){
        float sr = uRes.x / uRes.y;
        float ir = uImageRes.x / uImageRes.y;
        vec2 o = uv;
        if (sr > ir) { float s = ir / sr; o.y = (uv.y - 0.5) * s + 0.5; }
        else          { float s = sr / ir; o.x = (uv.x - 0.5) * s + 0.5; }
        return o;
      }

      void main(){
        vec2 uv = vUv;

        // Champ de déplacement liquide (sinus en couches)
        float flow = sin(uv.x * 7.0 + uTime * 0.5) * cos(uv.y * 5.0 - uTime * 0.42);
        float flow2 = sin((uv.x + uv.y) * 9.0 - uTime * 0.6);

        float d = distance(uv, uMouse);
        float infl = smoothstep(0.45, 0.0, d) * uHover;
        float vel = abs(uVelocity);

        float amp = 0.0022 + infl * 0.018 + vel * 0.04;
        vec2 disp = vec2(flow, flow2) * amp;

        vec2 buv = coverUv(uv + disp);

        // RGB-shift orienté vers le curseur (renforcé au survol / au scroll)
        vec2 dir = normalize(uv - uMouse + 0.0001);
        float shift = 0.0015 + infl * 0.010 + vel * 0.02;
        float r = texture2D(uTex, buv + dir * shift).r;
        float g = texture2D(uTex, buv).g;
        float b = texture2D(uTex, buv - dir * shift).b;
        vec3 col = vec3(r, g, b);

        // Étalonnage chaud (ambre) + léger contraste
        col = mix(col, col * vec3(1.06, 1.0, 0.9), 0.5);
        col = (col - 0.5) * 1.06 + 0.5;
        col += vec3(0.05, 0.03, 0.0) * infl;

        // Grain argentique
        float grain = (hash(uv * (uTime + 1.0)) - 0.5) * 0.05;
        col += grain;

        // Vignette
        float vig = smoothstep(1.15, 0.35, distance(uv, vec2(0.5)));
        col *= mix(0.62, 1.0, vig);

        // Révélation verticale au chargement
        float reveal = smoothstep(uReveal - 0.15, uReveal + 0.05, 1.0 - uv.y);
        gl_FragColor = vec4(col, reveal);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  // Texture
  const loader = new THREE.TextureLoader();
  loader.load(
    imgEl ? imgEl.getAttribute("src") : "assets/images/brand/storefront.png",
    (tex) => {
      tex.minFilter = THREE.LinearFilter;
      uniforms.uTex.value = tex;
      uniforms.uImageRes.value.set(tex.image.width, tex.image.height);
      // Révélation + masquage de l'image de secours
      if (window.gsap) {
        window.gsap.to(uniforms.uReveal, { value: 1.2, duration: 1.4, ease: "power2.out", delay: 0.1 });
      } else { uniforms.uReveal.value = 1.2; }
    },
    undefined,
    () => fail()
  );

  // Dimensionnement
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  resize();
  window.addEventListener("resize", resize);

  // Interaction
  let targetHover = 0;
  hero.addEventListener("mousemove", (e) => {
    const r = hero.getBoundingClientRect();
    uniforms.uMouse.value.set((e.clientX - r.left) / r.width, 1.0 - (e.clientY - r.top) / r.height);
    targetHover = 1;
  });
  hero.addEventListener("mouseleave", () => { targetHover = 0; });

  let lastScroll = window.scrollY;
  let velo = 0;

  const clock = new THREE.Clock();
  function tick() {
    uniforms.uTime.value = clock.getElapsedTime();
    uniforms.uHover.value += (targetHover - uniforms.uHover.value) * 0.06;

    const sc = window.scrollY;
    const raw = (sc - lastScroll) / window.innerHeight;
    lastScroll = sc;
    velo += (raw - velo) * 0.15;
    uniforms.uVelocity.value = velo * 0.9 + uniforms.uVelocity.value * 0.6;
    uniforms.uVelocity.value = Math.max(-0.5, Math.min(0.5, uniforms.uVelocity.value * 0.85));

    if (uniforms.uTex.value) renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();
}
