export function beginWebGLProgram(gl, vertex, fragment) {
  const completion = gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return { program, completion };
}

export function readyWebGLProgram(gl, { program, completion }) {
  // Querying link status directly can stall the main thread on first use.
  if (completion !== undefined && !gl.getProgramParameter(program, completion)) return null;
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  const message = gl.getProgramInfoLog(program);
  gl.deleteProgram(program);
  throw Error(message || 'WebGL program link failed');
}
