'use client';

import * as React from 'react';

/**
 * ShaderBackdrop — a lightweight WebGL fragment-shader backdrop.
 *
 * Renders a slow, domain-warped fbm flow tinted to the editorial paper/coral
 * palette. No three.js: one fullscreen triangle, one program, ~3kb of GLSL.
 *
 * Good-citizen defaults:
 *  - honors prefers-reduced-motion (paints a single static frame, no loop)
 *  - pauses the rAF loop when scrolled offscreen (IntersectionObserver)
 *  - pauses when the tab is hidden (visibilitychange)
 *  - caps device pixel ratio so big retina canvases stay cheap
 *  - if WebGL is unavailable it renders nothing, letting the CSS
 *    `editorial-mesh` fallback on the parent show through
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// 2D simplex noise (Ashima Arts, public domain) + fbm + domain warp.
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uPaper;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;

vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p){
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++){
    s += a * snoise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return s;
}

void main(){
  // aspect-correct uv around center
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float t = uTime * 0.045;

  // domain warp: noise of noise -> soft flowing structure
  vec2 q = vec2(fbm(p * 1.4 + vec2(0.0, t)), fbm(p * 1.4 + vec2(5.2, 1.3 - t)));
  vec2 r = vec2(fbm(p * 1.4 + 1.7 * q + vec2(1.7 - t, 9.2)),
                fbm(p * 1.4 + 1.7 * q + vec2(8.3, 2.8 + t)));
  float f = fbm(p * 1.4 + 2.4 * r);

  // remap into 0..1 fields for color mixing
  float m1 = smoothstep(-0.6, 0.8, f);
  float m2 = smoothstep(0.0, 1.0, length(q) * 0.9);
  float m3 = smoothstep(0.2, 1.0, r.x * 0.5 + 0.5);

  vec3 col = uPaper;
  col = mix(col, uColorA, clamp(m1 * uIntensity, 0.0, 1.0));
  col = mix(col, uColorB, clamp(m2 * uIntensity * 0.85, 0.0, 1.0));
  col = mix(col, uColorC, clamp(m3 * uIntensity * 0.55, 0.0, 1.0));

  // gentle vignette toward paper at the edges so it blends into the page
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.1, 1.0)));
  col = mix(uPaper, col, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

type RGB = [number, number, number];

type Props = {
  className?: string;
  intensity?: number;
  paper?: RGB;
  colorA?: RGB;
  colorB?: RGB;
  colorC?: RGB;
};

export function ShaderBackdrop({
  className,
  intensity = 0.85,
  paper = [0.957, 0.937, 0.898],
  colorA = [0.957, 0.6, 0.42], // warm peach
  colorB = [0.878, 0.29, 0.149], // burnt coral / vermilion
  colorC = [0.886, 0.76, 0.66], // soft rose
}: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  // Holds the live GL controller so the lightweight uniforms effect can push
  // intensity/color updates (and repaint while paused) without rebuilding.
  const ctrlRef = React.useRef<{
    setUniforms: (p: Props) => void;
    paintIfPaused: () => void;
  } | null>(null);

  // Heavy setup runs once on mount. Owns the GL context, the render loop, and
  // the full lifecycle (resize, offscreen/visibility pause, context loss).
  React.useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    // Non-null binding so the nested closures stay typed.
    const canvas: HTMLCanvasElement = canvasEl;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dprCap = 1.5;

    let gl: WebGLRenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let buf: WebGLBuffer | null = null;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uIntensity: WebGLUniformLocation | null = null;
    let uPaper: WebGLUniformLocation | null = null;
    let uColorA: WebGLUniformLocation | null = null;
    let uColorB: WebGLUniformLocation | null = null;
    let uColorC: WebGLUniformLocation | null = null;

    // Latest props (kept current by the uniforms effect below).
    let props: Props = { intensity, paper, colorA, colorB, colorC };

    let raf = 0;
    let start = 0;
    let onScreen = true;
    let lost = false;

    function setUniforms(p: Props) {
      props = p;
      if (!gl || !prog || lost) return;
      gl.useProgram(prog);
      gl.uniform1f(uIntensity, p.intensity ?? 0.85);
      if (p.paper) gl.uniform3fv(uPaper, p.paper);
      if (p.colorA) gl.uniform3fv(uColorA, p.colorA);
      if (p.colorB) gl.uniform3fv(uColorB, p.colorB);
      if (p.colorC) gl.uniform3fv(uColorC, p.colorC);
    }

    function resize() {
      if (!gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      // Resizing clears the drawing buffer; repaint immediately when the
      // render loop isn't running (reduced motion, offscreen, or hidden) so
      // the canvas never goes blank.
      if (reduce || !raf) paintStatic();
    }

    function paintStatic() {
      if (!gl || lost) return;
      gl.uniform1f(uTime, 12.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function frame(now: number) {
      if (!gl || lost) {
        raf = 0;
        return;
      }
      if (!start) start = now;
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (raf || reduce || !onScreen || document.hidden || lost) return;
      raf = requestAnimationFrame(frame);
    }
    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    // (Re)build the whole GL pipeline. Returns false if WebGL is unavailable,
    // in which case the CSS `editorial-mesh` fallback shows through.
    function initGL(): boolean {
      gl =
        (canvas.getContext('webgl', {
          antialias: true,
          alpha: true,
          premultipliedAlpha: false,
        }) as WebGLRenderingContext | null) ?? null;
      if (!gl) return false;

      vs = compile(gl, gl.VERTEX_SHADER, VERT);
      fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      prog = gl.createProgram();
      if (!prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);

      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      uRes = gl.getUniformLocation(prog, 'uRes');
      uTime = gl.getUniformLocation(prog, 'uTime');
      uIntensity = gl.getUniformLocation(prog, 'uIntensity');
      uPaper = gl.getUniformLocation(prog, 'uPaper');
      uColorA = gl.getUniformLocation(prog, 'uColorA');
      uColorB = gl.getUniformLocation(prog, 'uColorB');
      uColorC = gl.getUniformLocation(prog, 'uColorC');

      setUniforms(props);
      resize();
      return true;
    }

    if (!initGL()) return;

    if (reduce) paintStatic();
    else startLoop();

    // expose to the uniforms effect
    ctrlRef.current = {
      setUniforms,
      paintIfPaused: () => {
        if (reduce || !raf) paintStatic();
      },
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        if (onScreen) startLoop();
        else stopLoop();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    function onVis() {
      if (document.hidden) stopLoop();
      else startLoop();
    }
    document.addEventListener('visibilitychange', onVis);

    function onLost(e: Event) {
      e.preventDefault(); // allow a restore
      lost = true;
      stopLoop();
    }
    function onRestored() {
      lost = false;
      start = 0;
      if (initGL()) {
        if (reduce) paintStatic();
        else startLoop();
      }
    }
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return () => {
      ctrlRef.current = null;
      stopLoop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (gl) {
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        gl.deleteBuffer(buf);
      }
    };
    // Mount once; prop updates flow through the uniforms effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Light effect: push intensity/color changes as uniform writes (no shader
  // rebuild) and repaint a frame if the loop is currently paused.
  React.useEffect(() => {
    const c = ctrlRef.current;
    if (!c) return;
    c.setUniforms({ intensity, paper, colorA, colorB, colorC });
    c.paintIfPaused();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intensity, paper.join(), colorA.join(), colorB.join(), colorC.join()]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}
