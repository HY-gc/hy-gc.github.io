import fragment from "./git.frag?raw";

const canvas = document.querySelector<HTMLCanvasElement>("#git-light canvas")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const device = navigator as Navigator & {
  deviceMemory?: number;
  connection?: { saveData: boolean };
};

function setup() {
  if (
    reduced.matches ||
    device.hardwareConcurrency <= 2 ||
    (device.deviceMemory ?? 8) <= 2 ||
    device.connection?.saveData
  )
    return;
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  const vertex =
    "attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}";
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const attr = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const seconds = gl.getUniformLocation(program, "seconds");
  const size = gl.getUniformLocation(program, "size");
  let frame = 0,
    previous = 0,
    elapsed = 0,
    visible = false,
    failed = false,
    slow = 0;
  function update() {
    cancelAnimationFrame(frame);
    previous = 0;
    canvas.hidden = failed || reduced.matches || !visible;
    if (!canvas.hidden && visible && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const delta = previous ? now - previous : 0;
    if (previous && delta < 31) return;
    // Fall back after sustained frame drops, ignoring isolated stalls.
    slow = delta > 56 ? slow + 1 : Math.max(0, slow - 1);
    if (slow >= 18) {
      failed = true;
      update();
      return;
    }
    previous = now;
    elapsed += Math.min(delta, 100);
    gl!.uniform1f(seconds, elapsed / 1000);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  const target = canvas.parentElement!;
  new ResizeObserver(([entry]) => {
    const n = Math.min(
      1280,
      Math.round(entry.contentRect.width * Math.min(2, devicePixelRatio)),
    );
    canvas.width = canvas.height = n;
    gl.viewport(0, 0, n, n);
    gl.uniform1f(size, n);
  }).observe(target);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(target);
  canvas.addEventListener("webglcontextlost", () => {
    failed = true;
    update();
  });
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
}
setup();
