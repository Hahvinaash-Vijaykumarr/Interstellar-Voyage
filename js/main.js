const { mat4, vec3 } = glMatrix;

// WebGL global variables
let gl, program, modelBuffers, lastFrame, camera;

// Track keyboard state for movement controls
const keysPressed = {
  "w": false,  // Forward
  "a": false,  // Left
  "s": false,  // Backward
  "d": false,  // Right
  " ": false   // Up (jump/ascend)
};

// Configuration constants for the scene
const CONFIG = {
  MODEL_PATH: 'models/shuttle.obj',  // Path to 3D model
  BACKGROUND_COLOR: [0.02, 0.02, 0.05, 1.0],  // Dark space background
  FOV: 80,  // Field of view in degrees
  NEAR_CLIP: 0.1,  // Near clipping plane
  FAR_CLIP: 1000.0,  // Far clipping plane
  STAR_COUNT: 10000,  // Number of stars to generate
  STAR_COLORS: [  // Color palette for stars
    [1.0, 0.95, 0.8],  // Bright yellow-white
    [0.6, 0.8, 1.0],   // Blue
    [1.0, 0.6, 0.6]    // Red
  ],
  STAR_SIZE_RANGE: [3.0, 6.0]  // Min/max star sizes
};

/**
 * Initializes the WebGL context and starts the application
 */
async function init() {
  // Get canvas and WebGL context
  const canvas = document.getElementById('webgl');
  gl = canvas.getContext('webgl');
  if (!gl) return alert('WebGL not supported!');

  // Set up canvas and event listeners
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
  createStars();  // Generate starfield
  setupEventListeners();
  initProjectionMatrix();

  // Get uniform location for view matrix
  const uViewMatrix = gl.getUniformLocation(program, "uViewMatrix");

  // Start render loop
  lastFrame = performance.now();
  function renderLoop(timestamp) {
    // Calculate time since last frame
    const deltaTime = (timestamp - lastFrame) / 1000;
    lastFrame = timestamp;

    // Clear screen and update view matrix
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uViewMatrix, false, camera.getViewMatrix());

    // Render scene if shaders are loaded
    if (program) {
      renderStars();
      if (modelBuffers && !camera.isFirstPerson) {
        renderModel();
      }
    }

    // Update camera position
    camera.update(deltaTime, keysPressed);

    // Continue animation loop
    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);
}

/**
 * Initializes the projection matrix
 */
function initProjectionMatrix() {
  gl.useProgram(program);
  const projectionMatrix = mat4.create();
  mat4.perspective(
    projectionMatrix,
    CONFIG.FOV * Math.PI / 180,  // Convert to radians
    gl.canvas.width / gl.canvas.height,
    CONFIG.NEAR_CLIP,
    CONFIG.FAR_CLIP
  );

  // Set projection matrix uniform
  const uProjectionMatrix = gl.getUniformLocation(program, "uProjectionMatrix");
  gl.uniformMatrix4fv(uProjectionMatrix, false, projectionMatrix);
}

/**
 * Resizes canvas to match window size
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
    // Load shader source files
    const vertSource = await fetch('shaders/vertex.vs').then(r => r.text());
    const fragSource = await fetch('shaders/fragment.fs').then(r => r.text());

    // Compile shaders
    const vertexShader = compileShader(gl.VERTEX_SHADER, vertSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vertexShader || !fragmentShader) throw new Error('Shader compilation failed');

    // Create and link program
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }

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

    // Add slight variation to colors
    starColors[i * 3] = color[0] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 1] = color[1] * (0.9 + Math.random() * 0.1);
    starColors[i * 3 + 2] = color[2] * (0.9 + Math.random() * 0.1);

    // Random sizes within defined range
    starSizes[i] = CONFIG.STAR_SIZE_RANGE[0] +
      Math.random() * (CONFIG.STAR_SIZE_RANGE[1] - CONFIG.STAR_SIZE_RANGE[0]);
  }

  // Store star data in buffers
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
  // Key press handlers
  window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();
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
    // Toggle view mode with 'v' key
    if (key === 'v') {
      camera.toggleViewMode();
      e.preventDefault();
    }
  });
}

/**
 * Renders the starfield
 */
function renderStars() {
  gl.useProgram(program);

  // Set model matrix to identity (stars are in world space)
  const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
  gl.uniformMatrix4fv(uModelMatrix, false, mat4.create());

  // Pass current time to shader for animations
  const uTime = gl.getUniformLocation(program, "uTime");
  gl.uniform1f(uTime, performance.now() / 1000);

  // Set up position attribute
  const aPosition = gl.getAttribLocation(program, "aPosition");
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.stars.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  // Set up color attribute
  const aColor = gl.getAttribLocation(program, "aColor");
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.stars.color);
  gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aColor);

  // Enable point rendering features and draw
  gl.enable(gl.PROGRAM_POINT_SIZE);
  gl.drawArrays(gl.POINTS, 0, modelBuffers.stars.vertexCount);
  gl.disable(gl.PROGRAM_POINT_SIZE);
}

/**
 * Renders the spaceship model
 */
function renderModel() {
  gl.useProgram(program);

  // Create model matrix for the shuttle
  const modelMatrix = mat4.create();

  // Position model slightly below camera in third-person view
  mat4.translate(modelMatrix, modelMatrix, [
    camera.shuttlePosition[0],
    camera.shuttlePosition[1] - 5,
    camera.shuttlePosition[2]
  ]);

  // Rotate model 180 degrees (models often face backwards by default)
  mat4.rotateY(modelMatrix, modelMatrix, Math.PI);

  // Rotate to match camera direction
  const target = vec3.create();
  vec3.add(target, camera.shuttlePosition, camera.shuttleDirection);
  mat4.targetTo(modelMatrix, camera.shuttlePosition, target, camera.shuttleUp);

  // Set model matrix uniform
  const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
  gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);

  // Set up vertex attributes
  const aPosition = gl.getAttribLocation(program, "aPosition");
  const aNormal = gl.getAttribLocation(program, "aNormal");

  // Bind vertex data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  // Bind normal data
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.normal);
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  // Draw model
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, modelBuffers.indices);
  gl.drawElements(gl.TRIANGLES, modelBuffers.vertexCount, gl.UNSIGNED_SHORT, 0);
}

// Start application when page loads
window.onload = init;