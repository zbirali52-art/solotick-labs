/* SoloTick Labs — Real-Time WebGL Volumetric Topological Shader Background
   Domain-warped FBM caustics + cursor light refraction + Lenis scroll uniform. */
(() => {
  'use strict';

  const THEMES = {
    sapphire: {
      c1: [0.02, 0.05, 0.14],
      c2: [0.08, 0.72, 0.88],
      c3: [0.38, 0.36, 0.94],
      c4: [0.06, 0.73, 0.51]
    },
    emerald: {
      c1: [0.01, 0.07, 0.05],
      c2: [0.12, 0.84, 0.58],
      c3: [0.05, 0.58, 0.53],
      c4: [0.22, 0.74, 0.97]
    },
    obsidian: {
      c1: [0.02, 0.02, 0.04],
      c2: [0.65, 0.55, 0.98],
      c3: [0.22, 0.74, 0.97],
      c4: [0.95, 0.32, 0.52]
    }
  };

  let currentTheme = 'sapphire';
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let scrollProgress = 0;

  window.setShaderTheme = function(name) {
    if (THEMES[name]) currentTheme = name;
  };

  window.setShaderScroll = function(val) {
    scrollProgress = val;
  };

  function initWebGLBackground() {
    const canvas = document.getElementById('ambient-canvas');
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
            || canvas.getContext('experimental-webgl');

    if (!gl) {
      initFallback2D(canvas);
      return;
    }

    const vertSrc = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_scroll;
      uniform vec3 u_c1;
      uniform vec3 u_c2;
      uniform vec3 u_c3;
      uniform vec3 u_c4;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

        // Subtle cursor gravitational warp
        vec2 m = (u_mouse - 0.5) * vec2(u_res.x / min(u_res.x, u_res.y), u_res.y / min(u_res.x, u_res.y));
        float mDist = length(p - m);
        p += normalize(p - m + 0.001) * exp(-mDist * 2.6) * 0.14;

        float t = u_time * 0.14 + u_scroll * 0.45;
        vec2 q = vec2(fbm(p * 1.35 + vec2(t, t * 0.6)), fbm(p * 1.35 + vec2(5.2, 1.3) - t * 0.4));
        vec2 r = vec2(fbm(p * 1.8 + 2.2 * q + vec2(1.7, 9.2) + t * 0.3), fbm(p * 1.8 + 2.2 * q + vec2(8.3, 2.8) - t * 0.25));
        float f = fbm(p * 1.5 + 1.8 * r);

        // Volumetric silk ribbons + crisp topological contour lines
        float ribbon = smoothstep(0.32, 0.82, f);
        float ridge = 1.0 - abs(sin(f * 14.0 + u_time * 0.25));
        float contour = pow(clamp(ridge, 0.0, 1.0), 14.0) * 0.42;

        vec3 col = mix(u_c1, u_c3, clamp(f * 1.15, 0.0, 1.0) * 0.65);
        col = mix(col, u_c2, pow(ribbon, 2.0) * 0.58);
        col += u_c4 * smoothstep(0.62, 0.95, q.x) * 0.24;
        col += mix(u_c2, vec3(1.0), 0.35) * contour;

        // Cursor spotlight sheen
        float spot = exp(-mDist * 2.8) * 0.16;
        col += u_c2 * spot;

        // Vignette for crisp typography contrast
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.95;
        col *= clamp(vig, 0.38, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      initFallback2D(canvas);
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      initFallback2D(canvas);
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uScroll = gl.getUniformLocation(prog, 'u_scroll');
    const uC1 = gl.getUniformLocation(prog, 'u_c1');
    const uC2 = gl.getUniformLocation(prog, 'u_c2');
    const uC3 = gl.getUniformLocation(prog, 'u_c3');
    const uC4 = gl.getUniformLocation(prog, 'u_c4');

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', e => {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth);
      mouse.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    }, { passive: true });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();

    function render(now) {
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      const pal = THEMES[currentTheme] || THEMES.sapphire;
      const elapsed = reducedMotion ? 1.5 : (now - start) / 1000.0;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uScroll, scrollProgress);
      gl.uniform3fv(uC1, pal.c1);
      gl.uniform3fv(uC2, pal.c2);
      gl.uniform3fv(uC3, pal.c3);
      gl.uniform3fv(uC4, pal.c4);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reducedMotion) {
        requestAnimationFrame(render);
      }
    }

    requestAnimationFrame(render);
  }

  function initFallback2D(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const grad = ctx.createRadialGradient(canvas.width * 0.7, canvas.height * 0.3, 40, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.8);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0.25)');
    grad.addColorStop(0.5, 'rgba(99, 102, 241, 0.16)');
    grad.addColorStop(1, '#040711');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  document.addEventListener('DOMContentLoaded', initWebGLBackground);
})();
