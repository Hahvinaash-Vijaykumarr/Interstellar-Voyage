const { mat4 } = glMatrix;

let gl, shaderProgram, modelBuffers, spaceBuffers, lastFrame, camera;
const keysPressed = { "w": false, "a": false, "s": false, "d": false, " ": false };

const CONFIG = {
  MODEL_PATH: 'models/shuttle.obj',
  BACKGROUND_COLOR: [0.02, 0.02, 0.05, 1.0],
  FOV: 80,
  NEAR_CLIP: 0.1,
  FAR_CLIP: 1000.0,
  STAR_COUNT: 10000,
  NEBULA_COUNT: 5,
  STAR_COLORS: [
    [1.0, 0.95, 0.8],  // Bright yellow-white
    [0.6, 0.8, 1.0],   // Vivid blue
    [1.0, 0.6, 0.6]    // Vibrant red
  ],
  STAR_SIZE_RANGE: [3.0, 6.0], // Bigger size range
  NEBULA_COLORS: [
    [0.9, 0.4, 0.8], // Pink
    [0.3, 0.5, 1.0], // Blue
    [0.7, 0.3, 0.9]  // Purple
  ],
  NEBULA_SIZE_RANGE: [80, 200]
};

async function init() {
  const canvas = document.getElementById('webgl');
  gl = canvas.getContext('webgl');
  if (!gl) return alert('WebGL not supported!');

  resizeCanvas(canvas);
  window.addEventListener('resize', () => resizeCanvas(canvas));

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  camera = new Camera();
  shaderProgram = await loadShaders();
  await loadModel();
  createSpaceEnvironment();
  setupEventListeners();

  lastFrame = performance.now();
  requestAnimationFrame(renderLoop);
}

function resizeCanvas(canvas) {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}

async function loadShaders() {
  try {
    const vertSource = await fetch('shaders/vertex.vs').then(r => r.text());
    const fragSource = await fetch('shaders/fragment.fs').then(r => r.text());

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vertexShader || !fragmentShader) throw new Error('Shader compilation failed');

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

    return program;
  } catch (error) {
    console.error('Shader error:', error);
    return null;
  }
}

function compileShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

async function loadModel() {
  return new Promise((resolve, reject) => {
    new ModelLoader(CONFIG.MODEL_PATH).load(modelData => {
      modelBuffers = {
        position: createBuffer(gl.ARRAY_BUFFER, modelData.vertices),
        normal: createBuffer(gl.ARRAY_BUFFER, modelData.normals),
        indices: createBuffer(gl.ELEMENT_ARRAY_BUFFER, modelData.indices),
        vertexCount: modelData.indices.length
      };
      resolve();
    });
  });
}

function createSpaceEnvironment() {
  // Create brighter, larger stars
  const starPositions = new Float32Array(CONFIG.STAR_COUNT * 3);
  const starColors = new Float32Array(CONFIG.STAR_COUNT * 3);
  const starSizes = new Float32Array(CONFIG.STAR_COUNT);

  for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
    // Position
    starPositions[i * 3] = (Math.random() - 0.5) * 2000;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 2000;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 2000;

    // Brighter colors
    const starType = Math.random();
    let color;
    if (starType < 0.6) color = CONFIG.STAR_COLORS[0];
    else if (starType < 0.8) color = CONFIG.STAR_COLORS[1];
    else color = CONFIG.STAR_COLORS[2];

    starColors[i * 3] = color[0] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 1] = color[1] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 2] = color[2] * (0.9 + Math.random() * 0.1);

    // Larger sizes (using properly defined STAR_SIZE_RANGE)
    starSizes[i] = CONFIG.STAR_SIZE_RANGE[0] +
      Math.random() * (CONFIG.STAR_SIZE_RANGE[1] - CONFIG.STAR_SIZE_RANGE[0]);
  }

  // Create nebulae
  const nebulaPositions = new Float32Array(CONFIG.NEBULA_COUNT * 3);
  const nebulaColors = new Float32Array(CONFIG.NEBULA_COUNT * 3);
  const nebulaSizes = new Float32Array(CONFIG.NEBULA_COUNT);

  for (let i = 0; i < CONFIG.NEBULA_COUNT; i++) {
    nebulaPositions[i * 3] = (Math.random() - 0.5) * 1500;
    nebulaPositions[i * 3 + 1] = (Math.random() - 0.5) * 1500;
    nebulaPositions[i * 3 + 2] = (Math.random() - 0.5) * 1500;

    const colorType = Math.floor(Math.random() * CONFIG.NEBULA_COLORS.length);
    const baseColor = CONFIG.NEBULA_COLORS[colorType];

    nebulaColors[i * 3] = baseColor[0] * (0.8 + Math.random() * 0.2);
    nebulaColors[i * 3 + 1] = baseColor[1] * (0.8 + Math.random() * 0.2);
    nebulaColors[i * 3 + 2] = baseColor[2] * (0.8 + Math.random() * 0.2);

    nebulaSizes[i] = CONFIG.NEBULA_SIZE_RANGE[0] +
      Math.random() * (CONFIG.NEBULA_SIZE_RANGE[1] - CONFIG.NEBULA_SIZE_RANGE[0]);
  }

  spaceBuffers = {
    stars: {
      position: createBuffer(gl.ARRAY_BUFFER, starPositions),
      color: createBuffer(gl.ARRAY_BUFFER, starColors),
      size: createBuffer(gl.ARRAY_BUFFER, starSizes),
      vertexCount: CONFIG.STAR_COUNT
    },
    nebulae: {
      position: createBuffer(gl.ARRAY_BUFFER, nebulaPositions),
      color: createBuffer(gl.ARRAY_BUFFER, nebulaColors),
      size: createBuffer(gl.ARRAY_BUFFER, nebulaSizes),
      vertexCount: CONFIG.NEBULA_COUNT
    }
  };
}

function createBuffer(type, data) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(type, buffer);
  gl.bufferData(type, data, gl.STATIC_DRAW);
  return buffer;
}

function setupEventListeners() {
  window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();
    console.log("Key pressed:", key); // Debug log
    if (key in keysPressed) {
      keysPressed[key] = true;
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", e => {
    const key = e.key.toLowerCase();
    if (key in keysPressed) {
      keysPressed[key] = false;
      e.preventDefault();
    }
    // Explicitly handle 'v' key
    if (key === 'v') {
      camera.toggleViewMode();
      e.preventDefault();
      return; // Skip other handlers
    }
  });

  const canvas = gl.canvas;
  canvas.addEventListener('mousedown', e => camera.handleMouseDown(e.clientX, e.clientY));
  canvas.addEventListener('mousemove', e => camera.handleMouseMove(e.clientX, e.clientY));
  canvas.addEventListener(['mouseup', 'mouseleave'], () => camera.handleMouseUp());
  canvas.addEventListener('wheel', e => {
    camera.handleWheel(e.deltaY);
    e.preventDefault();
  }, { passive: false });
}

function renderLoop(timestamp) {
  const deltaTime = (timestamp - lastFrame) / 1000;
  lastFrame = timestamp;

  gl.clearColor(...CONFIG.BACKGROUND_COLOR);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (shaderProgram) {
    renderSpace();
    if (modelBuffers) renderModel();
  }
  camera.update(deltaTime, keysPressed);

  requestAnimationFrame(renderLoop);
}

function renderSpace() {
  const projectionMatrix = mat4.create();
  mat4.perspective(
    projectionMatrix,
    CONFIG.FOV * Math.PI / 180,
    gl.canvas.width / gl.canvas.height,
    CONFIG.NEAR_CLIP,
    CONFIG.FAR_CLIP
  );

  gl.useProgram(shaderProgram);

  // Set common uniforms
  const uProjectionMatrix = gl.getUniformLocation(shaderProgram, "uProjectionMatrix");
  const uViewMatrix = gl.getUniformLocation(shaderProgram, "uViewMatrix");
  const uModelMatrix = gl.getUniformLocation(shaderProgram, "uModelMatrix");
  const uTime = gl.getUniformLocation(shaderProgram, "uTime");

  gl.uniformMatrix4fv(uProjectionMatrix, false, projectionMatrix);
  gl.uniformMatrix4fv(uViewMatrix, false, camera.getViewMatrix());
  gl.uniformMatrix4fv(uModelMatrix, false, mat4.create());
  gl.uniform1f(uTime, performance.now() / 1000);

  // Render stars
  const aPosition = gl.getAttribLocation(shaderProgram, "aPosition");
  const aColor = gl.getAttribLocation(shaderProgram, "aColor");

  gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffers.stars.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffers.stars.color);
  gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aColor);

  gl.drawArrays(gl.POINTS, 0, spaceBuffers.stars.vertexCount);

  // Render nebulae
  const aSize = gl.getAttribLocation(shaderProgram, "aSize");

  gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffers.nebulae.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffers.nebulae.color);
  gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, spaceBuffers.nebulae.size);
  gl.vertexAttribPointer(aSize, 1, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aSize);

  gl.enable(gl.PROGRAM_POINT_SIZE);
  gl.enable(gl.BLEND);
  gl.drawArrays(gl.POINTS, 0, spaceBuffers.nebulae.vertexCount);
  gl.disable(gl.BLEND);
  gl.disable(gl.PROGRAM_POINT_SIZE);
}

function renderModel() {
  const projectionMatrix = mat4.create();
  if (camera.isFirstPerson) return;
  mat4.perspective(
    projectionMatrix,
    CONFIG.FOV * Math.PI / 180,
    gl.canvas.width / gl.canvas.height,
    CONFIG.NEAR_CLIP,
    CONFIG.FAR_CLIP
  );

  const modelMatrix = mat4.create();
  mat4.translate(modelMatrix, modelMatrix, [
    camera.shuttlePosition[0],
    camera.shuttlePosition[1] - 5,
    camera.shuttlePosition[2]
  ]);

  // Add 180-degree rotation around the Y-axis
  mat4.rotateY(modelMatrix, modelMatrix, Math.PI);

  // Rotate model to match shuttle direction
  const target = glMatrix.vec3.create();
  glMatrix.vec3.add(target, camera.shuttlePosition, camera.shuttleDirection);
  mat4.targetTo(modelMatrix, camera.shuttlePosition, target, camera.shuttleUp);

  gl.useProgram(shaderProgram);

  // Set uniforms
  const uProjectionMatrix = gl.getUniformLocation(shaderProgram, "uProjectionMatrix");
  const uViewMatrix = gl.getUniformLocation(shaderProgram, "uViewMatrix");
  const uModelMatrix = gl.getUniformLocation(shaderProgram, "uModelMatrix");

  gl.uniformMatrix4fv(uProjectionMatrix, false, projectionMatrix);
  gl.uniformMatrix4fv(uViewMatrix, false, camera.getViewMatrix());
  gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);

  // Set attributes
  const aPosition = gl.getAttribLocation(shaderProgram, "aPosition");
  const aNormal = gl.getAttribLocation(shaderProgram, "aNormal");

  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.normal);
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, modelBuffers.indices);
  gl.drawElements(gl.TRIANGLES, modelBuffers.vertexCount, gl.UNSIGNED_SHORT, 0);
}

window.onload = init;