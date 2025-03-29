const { mat4, vec3 } = glMatrix;

// WebGL global variables
let gl, program, modelBuffers, lastFrame, camera, exhaust;

// Track keyboard state for movement controls
const keysPressed = {
  w: false, // Forward
  a: false, // Left
  s: false, // Backward
  d: false, // Right
  " ": false, // Up (jump/ascend)
};

// Configuration constants for the scene
const CONFIG = {
  MODEL_PATH: "models/shuttle.obj", // Path to 3D model
  BACKGROUND_COLOR: [0.02, 0.02, 0.05, 1.0], // Dark space background
  FOV: 80, // Field of view in degrees
  NEAR_CLIP: 0.1, // Near clipping plane
  FAR_CLIP: 10000.0, // Far clipping plane
  STAR_COUNT: 10000, // Reduced count for better performance with larger stars
  STAR_COLORS: [
    // Expanded color palette for stars
    [1.0, 0.95, 0.8], // Bright yellow-white
    [0.6, 0.8, 1.0], // Blue
    [1.0, 0.6, 0.6], // Red
    [0.8, 1.0, 0.6], // Green
    [1.0, 0.8, 0.2], // Yellow
    [0.8, 0.6, 1.0], // Purple
    [1.0, 0.5, 0.0], // Orange
    [0.2, 1.0, 1.0], // Cyan
  ],
  STAR_SIZE_RANGE: [1.0, 3.0], // Increased size range
  PLANETS: [
    { position: [300, 0, -500], radius: 50, color: [1.0, 0.5, 0.2] }, // Orange planet
    { position: [-800, 100, 300], radius: 80, color: [0.2, 0.5, 1.0] }, // Blue planet
    { position: [500, -200, -1000], radius: 120, color: [0.8, 0.8, 0.8] }, // Grey moon
    { position: [1500, -500, 200], radius: 60, color: [0.9, 0.3, 0.3] }, // Red planet
    { position: [-1200, 300, -900], radius: 100, color: [0.5, 0.5, 0.2] }, // Yellow planet
    { position: [2000, 400, 600], radius: 150, color: [0.3, 0.3, 1.0] }, // Blue giant
    { position: [800, 800, -300], radius: 30, color: [0.5, 1.0, 0.5] }, // Green planet
    { position: [-1500, -700, 500], radius: 90, color: [0.4, 0.1, 0.7] }, // Purple planet
    { position: [0, -1000, 1500], radius: 45, color: [0.9, 0.9, 0.0] }, // Yellow moon
    { position: [-600, 500, -400], radius: 110, color: [1.0, 0.0, 0.5] }, // Pink planet
    { position: [1200, -300, -1200], radius: 70, color: [0.1, 1.0, 1.0] }, // Cyan planet
    { position: [-500, -600, 1000], radius: 135, color: [0.6, 0.2, 0.0] }, // Brown planet
    { position: [700, 900, 200], radius: 55, color: [0.1, 0.9, 0.1] }, // Light green planet
    { position: [200, -300, 1800], radius: 85, color: [0.3, 0.3, 0.3] }, // Dark grey planet
    { position: [1200, 1000, 400], radius: 100, color: [0.7, 0.1, 0.9] }, // Violet planet
    { position: [-1000, 200, -1500], radius: 150, color: [0.6, 0.7, 0.9] }, // Light blue planet
    { position: [-1300, -500, 800], radius: 90, color: [0.7, 0.5, 0.0] }, // Gold planet
  ],
  SHUTTLE_COLOR: [0.0, 0.0, 0.0], // Cool metallic white
  HALO_COLOR: [0.5, 0.7, 1.0], // Blueish halo color
  HALO_PULSE_SPEED: 1.5,
};

let haloProgram, haloBuffers;

/**
 * Initializes the WebGL context and starts the application
 */
async function init() {
  // Get canvas and WebGL context
  const canvas = document.getElementById("webgl");
  gl = canvas.getContext("webgl");
  if (!gl) return alert("WebGL not supported!");

  // Create intro elements if they don't exist
  if (!document.getElementById("intro-container")) {
    const introContainer = document.createElement("div");
    introContainer.id = "intro-container";
    introContainer.style.position = "absolute";
    introContainer.style.top = "0";
    introContainer.style.left = "0";
    introContainer.style.width = "100%";
    introContainer.style.height = "100%";
    introContainer.style.display = "flex";
    introContainer.style.flexDirection = "column";
    introContainer.style.justifyContent = "center";
    introContainer.style.alignItems = "center";
    introContainer.style.pointerEvents = "none";
    introContainer.style.zIndex = "100";
    introContainer.style.color = "white";
    introContainer.style.textAlign = "center";

    const title = document.createElement("h1");
    title.id = "intro-title";
    title.textContent = "SPACE TRAVEL";
    title.style.opacity = "0";
    title.style.transform = "translateY(50px)";
    title.style.transition = "opacity 1.5s ease-out, transform 1.5s ease-out";

    const subtitle = document.createElement("h2");
    subtitle.id = "intro-subtitle";
    subtitle.textContent = "Explore the Cosmos";
    subtitle.style.opacity = "0";
    subtitle.style.transform = "translateY(50px)";
    subtitle.style.transition =
      "opacity 1.5s ease-out 0.5s, transform 1.5s ease-out 0.5s";

    introContainer.appendChild(title);
    introContainer.appendChild(subtitle);
    document.body.appendChild(introContainer);
  }

  // Set up canvas and event listeners
  resizeCanvas(canvas);
  window.addEventListener("resize", () => resizeCanvas(canvas));

  // Enable WebGL features
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL); // Use LEQUAL instead of default LESS
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(...CONFIG.BACKGROUND_COLOR);

  // Initialize camera and load assets
  camera = new Camera();

  // Create and start intro animation
  const intro = new IntroAnimation(
    camera,
    camera.shuttlePosition,
    camera.shuttleDirection
  );
  intro.start();

  program = await loadShaders();
  await loadModel();
  createStars(); // Generate starfield
  setupEventListeners();
  initProjectionMatrix();

  exhausts = [
    new Exhaust(glMatrix.vec3.fromValues(2, 3.5, 22.5)),
    new Exhaust(glMatrix.vec3.fromValues(-2, 3.5, 22.5)),
    new Exhaust(glMatrix.vec3.fromValues(0, 7.5, 22.5)),
  ];

  // Add this right after the exhausts initialization
  const comets = Array.from({ length: 50 }, () => new Comet());

  // Get uniform location for view matrix
  const uViewMatrix = gl.getUniformLocation(program, "uViewMatrix");

  // Generate WebGL buffers for each planet: create sphere meshes, prepare vertex/normal/index buffers,
  // and store color and position data for efficient rendering
  planetBuffers = CONFIG.PLANETS.map((planet) => {
    const sphere = createSphere(planet.radius, planet.color);
    return {
      position: createBuffer(gl.ARRAY_BUFFER, sphere.vertices),
      normal: createBuffer(gl.ARRAY_BUFFER, sphere.normals),
      indices: createBuffer(gl.ELEMENT_ARRAY_BUFFER, sphere.indices),
      vertexCount: sphere.indices.length,
      color: sphere.color,
      positionData: planet.position,
    };
  });

  haloProgram = await loadHaloShaders();

  // Create halo buffers (use same model data but different shaders)
  haloBuffers = {
    position: modelBuffers.position,
    normal: modelBuffers.normal,
    indices: modelBuffers.indices,
    vertexCount: modelBuffers.vertexCount,
  };

  // Start render loop
  lastFrame = performance.now();
  let introComplete = false;
  function renderLoop(timestamp) {
    // Calculate time since last frame
    const deltaTime = (timestamp - lastFrame) / 1000;
    lastFrame = timestamp;

    // Clear screen and update view matrix
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uViewMatrix, false, camera.getViewMatrix());

    const projectionMatrix = mat4.create();
    mat4.perspective(
      projectionMatrix,
      (CONFIG.FOV * Math.PI) / 180,
      gl.canvas.width / gl.canvas.height,
      CONFIG.NEAR_CLIP,
      CONFIG.FAR_CLIP
    );

    // Render scene if shaders are loaded
    if (program) {
      renderStars();

      gl.useProgram(program);
      gl.uniformMatrix4fv(
        gl.getUniformLocation(program, "uProjectionMatrix"),
        false,
        projectionMatrix
      );
      gl.uniformMatrix4fv(
        gl.getUniformLocation(program, "uViewMatrix"),
        false,
        camera.getViewMatrix()
      );

      if (!camera.isFirstPerson) {
        exhausts.forEach((e) => e.render(camera));
      }

      // Render all planets
      planetBuffers.forEach((planet) => {
        renderPlanet(planet);
      });

      // Render all comets
      comets.forEach((comet) => {
        comet.update(deltaTime);
        comet.render(gl, program, camera);
      });

      if (modelBuffers && !camera.isFirstPerson) {
        renderModel();
      }
    }

    if (modelBuffers && !camera.isFirstPerson) {
      renderModel();
      renderHalo(projectionMatrix); // Add halo rendering
    }

    // Update camera position
    camera.update(deltaTime, keysPressed);

    // Continue animation loop
    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);
}

// New halo rendering function
function renderHalo(projectionMatrix) {
  gl.useProgram(haloProgram);

  // Set up matrices
  const modelMatrix = mat4.create();
  mat4.translate(modelMatrix, modelMatrix, [
    camera.shuttlePosition[0],
    camera.shuttlePosition[1] - 5,
    camera.shuttlePosition[2],
  ]);
  mat4.rotateY(modelMatrix, modelMatrix, Math.PI);

  const target = vec3.create();
  vec3.add(target, camera.shuttlePosition, camera.shuttleDirection);
  mat4.targetTo(modelMatrix, camera.shuttlePosition, target, camera.shuttleUp);

  // Slightly scale up the halo
  mat4.scale(modelMatrix, modelMatrix, [1.05, 1.05, 1.05]);

  // Set uniforms
  gl.uniformMatrix4fv(
    gl.getUniformLocation(haloProgram, "uModelMatrix"),
    false,
    modelMatrix
  );
  gl.uniformMatrix4fv(
    gl.getUniformLocation(haloProgram, "uViewMatrix"),
    false,
    camera.getViewMatrix()
  );
  gl.uniformMatrix4fv(
    gl.getUniformLocation(haloProgram, "uProjectionMatrix"),
    false,
    projectionMatrix
  );
  gl.uniform1f(
    gl.getUniformLocation(haloProgram, "uTime"),
    performance.now() / 1000
  );

  // Set up attributes
  const aPosition = gl.getAttribLocation(haloProgram, "aPosition");
  const aNormal = gl.getAttribLocation(haloProgram, "aNormal");

  gl.bindBuffer(gl.ARRAY_BUFFER, haloBuffers.position);
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  gl.bindBuffer(gl.ARRAY_BUFFER, haloBuffers.normal);
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  // Render with additive blending
  gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, haloBuffers.indices);
  gl.drawElements(gl.TRIANGLES, haloBuffers.vertexCount, gl.UNSIGNED_SHORT, 0);

  // Reset state
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

/**
 * Initializes the projection matrix
 */
function initProjectionMatrix() {
  gl.useProgram(program);
  const projectionMatrix = mat4.create();
  mat4.perspective(
    projectionMatrix,
    (CONFIG.FOV * Math.PI) / 180, // Convert to radians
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
    const vertSource = await fetch("shaders/vertex.vs").then((r) => r.text());
    const fragSource = await fetch("shaders/fragment.fs").then((r) => r.text());

    // Compile shaders
    const vertexShader = compileShader(gl.VERTEX_SHADER, vertSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vertexShader || !fragmentShader)
      throw new Error("Shader compilation failed");

    // Create and link program
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    const uShuttleColor = gl.getUniformLocation(program, "uShuttleColor");
    gl.uniform3fv(uShuttleColor, CONFIG.SHUTTLE_COLOR); // Initial color

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }

    return program;
  } catch (error) {
    console.error("Shader error:", error);
    return null;
  }
}

// New function to load halo shaders
async function loadHaloShaders() {
  try {
    const vertSource = await fetch("shaders/halo.vs").then((r) => r.text());
    const fragSource = await fetch("shaders/halo.fs").then((r) => r.text());
    // Compile shaders
    const vertexShader = compileShader(gl.VERTEX_SHADER, vertSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vertexShader || !fragmentShader)
      throw new Error("Shader compilation failed");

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
    console.error("Halo shader error:", error);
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
    new ModelLoader(CONFIG.MODEL_PATH).load((modelData) => {
      modelBuffers = {
        position: createBuffer(gl.ARRAY_BUFFER, modelData.vertices),
        normal: createBuffer(gl.ARRAY_BUFFER, modelData.normals),
        indices: createBuffer(gl.ELEMENT_ARRAY_BUFFER, modelData.indices),
        vertexCount: modelData.indices.length,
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
    // Random positions
    starPositions[i * 3] = (Math.random() - 0.5) * 3000;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 3000;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 3000;

    // More vibrant color assignment
    const colorIndex = Math.floor(Math.random() * CONFIG.STAR_COLORS.length);
    const baseColor = CONFIG.STAR_COLORS[colorIndex];

    // Boost color saturation
    starColors[i * 3] = Math.min(
      1.0,
      baseColor[0] * (0.9 + Math.random() * 0.3)
    );
    starColors[i * 3 + 1] = Math.min(
      1.0,
      baseColor[1] * (0.9 + Math.random() * 0.3)
    );
    starColors[i * 3 + 2] = Math.min(
      1.0,
      baseColor[2] * (0.9 + Math.random() * 0.3)
    );

    // Size with more variety
    starSizes[i] =
      CONFIG.STAR_SIZE_RANGE[0] +
      Math.pow(Math.random(), 2) *
        (CONFIG.STAR_SIZE_RANGE[1] - CONFIG.STAR_SIZE_RANGE[0]);
  }

  modelBuffers.stars = {
    position: createBuffer(gl.ARRAY_BUFFER, starPositions),
    color: createBuffer(gl.ARRAY_BUFFER, starColors),
    size: createBuffer(gl.ARRAY_BUFFER, starSizes),
    vertexCount: CONFIG.STAR_COUNT,
  };
}

/**
 * Creates spheres
 */
function createSphere(radius, color, latSegments = 32, lonSegments = 32) {
  const vertices = [];
  const normals = [];
  const indices = [];

  for (let lat = 0; lat <= latSegments; lat++) {
    const theta = (lat * Math.PI) / latSegments;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= lonSegments; lon++) {
      const phi = (lon * 2 * Math.PI) / lonSegments;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      const x = cosPhi * sinTheta;
      const y = cosTheta;
      const z = sinPhi * sinTheta;

      // Vertex position
      vertices.push(radius * x, radius * y, radius * z);

      // Normal (same as vertex for a perfect sphere)
      normals.push(x, y, z);
    }
  }

  // Modified indices generation:
  for (let lat = 0; lat < latSegments; lat++) {
    for (let lon = 0; lon < lonSegments; lon++) {
      const first = lat * (lonSegments + 1) + lon;
      const second = first + lonSegments + 1;

      // Counter-clockwise winding (WebGL default front face)
      indices.push(first, second, first + 1);
      indices.push(first + 1, second, second + 1);
    }
  }

  return {
    vertices: new Float32Array(vertices),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    color: color,
  };
}

/**
 * Renders planets
 */
function renderPlanet(planet) {
  gl.useProgram(program);

  const modelMatrix = mat4.create();
  mat4.translate(modelMatrix, modelMatrix, planet.positionData);

  // Get uniform locations
  const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
  const uColor = gl.getUniformLocation(program, "uColor");

  gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);
  gl.uniform3fv(uColor, planet.color); // Set the planet color

  // Bind position buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, planet.position);
  const aPosition = gl.getAttribLocation(program, "aPosition");
  gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosition);

  // Bind normal buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, planet.normal);
  const aNormal = gl.getAttribLocation(program, "aNormal");
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  // Draw planet
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, planet.indices);
  gl.drawElements(gl.TRIANGLES, planet.vertexCount, gl.UNSIGNED_SHORT, 0);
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
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key in keysPressed) {
      keysPressed[key] = true;
      e.preventDefault();
    }
    if (key === " ") {
      exhausts.forEach((e) => e.setCreate(true));
    }
  });

  window.addEventListener("keyup", (e) => {
    const key = e.key.toLowerCase();
    if (key in keysPressed) {
      keysPressed[key] = false;
      e.preventDefault();
    }
    // Toggle view mode with 'v' key
    if (key === "v") {
      camera.toggleViewMode();
      e.preventDefault();
    }
    if (key === " ") {
      exhausts.forEach((e) => e.setCreate(false));
    }
  });
}

/**
 * Renders the starfield
 */
function renderStars() {
  gl.useProgram(program);

  // Set model matrix to identity
  const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
  gl.uniformMatrix4fv(uModelMatrix, false, mat4.create());

  // Pass current time to shader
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

  // Set up size attribute
  const aSize = gl.getAttribLocation(program, "aSize");
  gl.bindBuffer(gl.ARRAY_BUFFER, modelBuffers.stars.size);
  gl.vertexAttribPointer(aSize, 1, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aSize);

  // Draw stars
  gl.drawArrays(gl.POINTS, 0, modelBuffers.stars.vertexCount);
}
/**
 * Renders the spaceship model
 */
function renderModel() {
  gl.useProgram(program);

  // Set shuttle color (white with metallic tint)
  const uShuttleColor = gl.getUniformLocation(program, "uShuttleColor");
  gl.uniform3fv(uShuttleColor, CONFIG.SHUTTLE_COLOR); // Cool white color

  // Create model matrix for the shuttle
  const modelMatrix = mat4.create();

  // Position model slightly below camera in third-person view
  mat4.translate(modelMatrix, modelMatrix, [
    camera.shuttlePosition[0],
    camera.shuttlePosition[1] - 5,
    camera.shuttlePosition[2],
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
