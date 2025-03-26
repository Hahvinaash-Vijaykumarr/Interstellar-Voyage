const { mat4 } = glMatrix;

// WebGL variables
let gl, program, modelBuffers, lastFrame, camera;

// Key states for movement control
const keysPressed = {
  "w": false,
  "a": false,
  "s": false,
  "d": false,
  " ": false
};

// Configuration constants
const CONFIG = {
  MODEL_PATH: 'models/shuttle.obj',
  BACKGROUND_COLOR: [0.02, 0.02, 0.05, 1.0],
  FOV: 80,
  NEAR_CLIP: 0.1,
  FAR_CLIP: 1000.0,
  STAR_COUNT: 10000,
  STAR_COLORS: [
    [1.0, 0.95, 0.8],  // Bright yellow-white
    [0.6, 0.8, 1.0],   // Blue
    [1.0, 0.6, 0.6]    // Red
  ],
  STAR_SIZE_RANGE: [3.0, 6.0]
};

/**
 * Initializes the WebGL context, loads shaders and model, and starts the render loop
 */
async function main() {
  const canvas = document.getElementById('webgl');
  gl = canvas.getContext('webgl');
  if (!gl) return alert('WebGL not supported!');

  // Set up canvas and viewport
  resizeCanvas(canvas);
  window.addEventListener('resize', () => resizeCanvas(canvas));

  // Enable WebGL features
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(...CONFIG.BACKGROUND_COLOR);

  // Initialize camera and load assets
  camera = new Camera();
  program = await loadShaders();
  await loadModel();
  createStars();  // Create starfield background

  // Set up event listeners
  setupEventListeners();
  initProjectionMatrix();

  const uViewMatrix = gl.getUniformLocation(shaderProgram, "uViewMatrix");

  // Start render loop
  lastFrame = performance.now();
  function renderLoop(timestamp) {
    const deltaTime = (timestamp - lastFrame) / 1000;
    lastFrame = timestamp;

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uViewMatrix, false, camera.getViewMatrix());

    if (shaderProgram) {
      renderSpace();
      if (modelBuffers) renderModel();
    }
    camera.update(deltaTime, keysPressed);

    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);
}

function initProjectionMatrix() {
  gl.useProgram(shaderProgram);
  const projectionMatrix = mat4.create();
  mat4.perspective(
    projectionMatrix,
    CONFIG.FOV * Math.PI / 180,
    gl.canvas.width / gl.canvas.height,
    CONFIG.NEAR_CLIP,
    CONFIG.FAR_CLIP
  );

  const uProjectionMatrix = gl.getUniformLocation(shaderProgram, "uProjectionMatrix");
  gl.uniformMatrix4fv(uProjectionMatrix, false, projectionMatrix);
}

/**
 * Resizes canvas to match display size
 */
function resizeCanvas(canvas) {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}

/**
 * Loads and compiles shaders
 */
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

/**
 * Compiles a single shader
 */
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

/**
 * Loads the 3D model
 */
async function loadModel() {
  return new Promise((resolve, _) => {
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

/**
 * Creates starfield background
 */
function createStars() {
  const starPositions = new Float32Array(CONFIG.STAR_COUNT * 3);
  const starColors = new Float32Array(CONFIG.STAR_COUNT * 3);
  const starSizes = new Float32Array(CONFIG.STAR_COUNT);

  for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
    // Random positions in a large volume
    starPositions[i * 3] = (Math.random() - 0.5) * 2000;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 2000;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 2000;

    // Random colors from predefined palette
    const starType = Math.random();
    let color;
    if (starType < 0.6) color = CONFIG.STAR_COLORS[0];
    else if (starType < 0.8) color = CONFIG.STAR_COLORS[1];
    else color = CONFIG.STAR_COLORS[2];

    starColors[i * 3] = color[0] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 1] = color[1] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 2] = color[2] * (0.9 + Math.random() * 0.1);

    // Random sizes
    starSizes[i] = CONFIG.STAR_SIZE_RANGE[0] +
      Math.random() * (CONFIG.STAR_SIZE_RANGE[1] - CONFIG.STAR_SIZE_RANGE[0]);
  }

  // Store in global variable
  modelBuffers.stars = {
    position: createBuffer(gl.ARRAY_BUFFER, starPositions),
    color: createBuffer(gl.ARRAY_BUFFER, starColors),
    size: createBuffer(gl.ARRAY_BUFFER, starSizes),
    vertexCount: CONFIG.STAR_COUNT
  };
}

/**
 * Creates a WebGL buffer
 */
function createBuffer(type, data) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(type, buffer);
  gl.bufferData(type, data, gl.STATIC_DRAW);
  return buffer;
}

/**
 * Sets up keyboard event listeners
 */
function setupEventListeners() {
  window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();
    if (key in keysPressed) {
      keysPressed[key] = true;
      e.preventDefault();
    }
    // Toggle view mode with 'v' key
    if (key === 'v') {
      camera.toggleViewMode();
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

  gl.uniformMatrix4fv(uModelMatrix, false, mat4.create());

  // Set vertex attributes
  const aPosition = gl.getAttribLocation(program, "aPosition");
  const aColor = gl.getAttribLocation(program, "aColor");

  // Bind star position data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.stars.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  // Bind star color data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.stars.color);
  gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aColor);

  // Enable point rendering features
  gl.enable(gl.PROGRAM_POINT_SIZE);
  gl.drawArrays(gl.POINTS, 0, modelBuffers.stars.vertexCount);
  gl.disable(gl.PROGRAM_POINT_SIZE);
}

/**
 * Renders the spaceship model
 */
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

  // Position model slightly below camera in third-person view
  const modelMatrix = mat4.create();
  mat4.translate(modelMatrix, modelMatrix, [
    camera.shuttlePosition[0],
    camera.shuttlePosition[1] - 5,
    camera.shuttlePosition[2]
  ]);

  // Rotate model to face correct direction
  mat4.rotateY(modelMatrix, modelMatrix, Math.PI);
  const target = glMatrix.vec3.create();
  glMatrix.vec3.add(target, camera.shuttlePosition, camera.shuttleDirection);
  mat4.targetTo(modelMatrix, camera.shuttlePosition, target, camera.shuttleUp);

  // Set uniforms
  const uModelMatrix = gl.getUniformLocation(shaderProgram, "uModelMatrix");
  gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);

  // Set vertex attributes
  const aPosition = gl.getAttribLocation(program, "aPosition");
  const aNormal = gl.getAttribLocation(program, "aNormal");

  // Bind model vertex data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  // Bind model normal data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.normal);
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  // Draw model
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, modelBuffers.indices);
  gl.drawElements(gl.TRIANGLES, modelBuffers.vertexCount, gl.UNSIGNED_SHORT, 0);
}

// Start application when page loads
window.onload = main;