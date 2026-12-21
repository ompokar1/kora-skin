"use client";

import { useEffect, useRef } from "react";

interface GradientWavesProps {
  /** Hex background base color, e.g. "#151311" */
  baseColor?: string;
  /** Hex primary luminous wave color, e.g. "#b57835" */
  waveColor?: string;
  /** Hex secondary subtle accent tint, e.g. "#5c7460" */
  accentColor?: string;
  /** Wave displacement intensity (0.5 - 4.0) */
  amplitude?: number;
  /** Animation speed multiplier */
  speed?: number;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERT_SRC = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_base;
uniform vec3 u_wave;
uniform vec3 u_accent;
uniform float u_amp;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv - 0.5;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);

  // Subtle mouse-reactive lens drift
  vec2 m = (u_mouse - 0.5) * 0.45;
  float dist = length(p - m);
  float ripple = exp(-dist * 2.4) * 0.08 * sin(dist * 9.0 - u_time * 1.8);

  float t = u_time;
  float w1 = sin(p.x * 2.1 + t * 0.65 + cos(p.y * 1.8 - t * 0.35) * 0.9) * 0.14 * u_amp;
  float w2 = cos(p.x * 1.5 - t * 0.48 + sin(p.y * 2.6 + t * 0.28) * 0.8) * 0.12 * u_amp;
  float w3 = sin((p.x + p.y) * 2.4 + t * 0.52) * 0.08 * u_amp;

  float band1 = smoothstep(-0.35, 0.45, p.y + w1 + ripple);
  float band2 = smoothstep(-0.28, 0.52, p.y - w2 + w3 * 0.5);
  float ridge = exp(-pow((p.y + w1 * 0.85 - 0.06) * 4.2, 2.0));
  float ridge2 = exp(-pow((p.y - w2 * 0.9 + 0.14) * 5.0, 2.0));

  vec3 col = mix(u_base, u_wave, clamp(ridge * 0.46 + (1.0 - band1) * 0.22, 0.0, 1.0));
  col = mix(col, u_accent, clamp(ridge2 * 0.36 + band2 * 0.14, 0.0, 1.0));

  // Soft edge glow driven by mouse position
  float mouseGlow = exp(-dist * 2.1) * 0.16;
  col += mix(u_wave, vec3(1.0), 0.25) * mouseGlow;

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * React Bits-inspired WebGL GradientWaves shader (zero extra dependencies).
 * Pauses automatically off-screen, responds smoothly to mouse movement, and
 * respects prefers-reduced-motion.
 */
export function GradientWaves({
  baseColor = "#151311",
  waveColor = "#B57835",
  accentColor = "#4C6350",
  amplitude = 1.6,
  speed = 0.55,
  className = "",
}: GradientWavesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl =
      canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }) ||
      canvas.getContext("experimental-webgl");
    if (!gl || !(gl instanceof WebGLRenderingContext)) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uBase = gl.getUniformLocation(program, "u_base");
    const uWave = gl.getUniformLocation(program, "u_wave");
    const uAccent = gl.getUniformLocation(program, "u_accent");
    const uAmp = gl.getUniformLocation(program, "u_amp");

    const baseRgb = hexToRgb(baseColor);
    const waveRgb = hexToRgb(waveColor);
    const accentRgb = hexToRgb(accentColor);
    gl.uniform3f(uBase, baseRgb[0], baseRgb[1], baseRgb[2]);
    gl.uniform3f(uWave, waveRgb[0], waveRgb[1], waveRgb[2]);
    gl.uniform3f(uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
    gl.uniform1f(uAmp, amplitude);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let targetMx = 0.5;
    let targetMy = 0.5;
    let curMx = 0.5;
    let curMy = 0.5;
    let visible = true;
    let rafId = 0;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Half-res shader buffer keeps it silky 60fps with natural soft diffusion
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.65;
      const w = Math.max(1, Math.round(rect.width * scale));
      const h = Math.max(1, Math.round(rect.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };

    const draw = (now: number) => {
      const elapsed = reduceMotion ? 0 : ((now - start) / 1000) * speed;
      curMx += (targetMx - curMx) * 0.05;
      curMy += (targetMy - curMy) * 0.05;
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, curMx, curMy);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (visible && !reduceMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      if (e.clientY < rect.top - 120 || e.clientY > rect.bottom + 120) return;
      targetMx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
      targetMy = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / Math.max(rect.height, 1)));
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !reduceMotion) {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(draw);
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    resize();
    draw(performance.now());
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [baseColor, waveColor, accentColor, amplitude, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={{ background: baseColor }}
    />
  );
}
