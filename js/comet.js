// comet.js
class Comet {
  constructor() {
    // Random position in a large volume around the camera
    this.position = vec3.fromValues(
      (Math.random() - 0.5) * 5000,
      (Math.random() - 0.5) * 5000,
      (Math.random() - 0.5) * 5000
    );

    // Fast, directional velocity
    const speed = 120 + Math.random() * 180; // Speed range (120-300)
    this.velocity = vec3.fromValues(
      (Math.random() - 0.5) * speed,
      (Math.random() - 0.5) * speed * 0.2, // Minimal vertical movement
      (Math.random() - 0.5) * speed
    );

    // Light grey color with slight variation
    this.color = vec3.fromValues(
      0.7 + Math.random() * 0.1,  // Light grey base (0.7-0.8)
      0.7 + Math.random() * 0.1,
      0.7 + Math.random() * 0.1
    );

    // Size range - slightly larger
    this.size = 4 + Math.random() * 8; // 4-12 units

    // Rotation properties
    this.rotationAxis = vec3.fromValues(
      Math.random() - 0.5,
      Math.random() - 0.5,
      Math.random() - 0.5
    );
    vec3.normalize(this.rotationAxis, this.rotationAxis);
    this.rotationSpeed = Math.random() * 0.1; // Faster rotation
    this.rotationAngle = 0;

    // Create geometry
    this.geometry = this.createIrregularShape();
    this.buffers = null;
    this.spawnTime = performance.now();
  }

  createIrregularShape() {
    // Icosahedron base vertices (same as before)
    const t = (1 + Math.sqrt(5)) / 2;
    let vertices = new Float32Array([
      -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0,
      0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t,
      t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1
    ]);

    // Modify vertices for irregularity
    for (let i = 0; i < vertices.length; i += 3) {
      // Apply randomness
      vertices[i] *= 0.6 + Math.random() * 0.8;
      vertices[i + 1] *= 0.6 + Math.random() * 0.8;
      vertices[i + 2] *= 0.6 + Math.random() * 0.8;

      // Add spikes
      if (Math.random() > 0.4) {
        const spikeFactor = 1.5 + Math.random() * 1.5;
        vertices[i] *= spikeFactor;
        vertices[i + 1] *= spikeFactor;
        vertices[i + 2] *= spikeFactor;
      }
    }

    // Indices and normals calculation (same as before)
    const indices = new Uint16Array([
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
      1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
      3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
      4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1
    ]);

    // Calculate normals
    const normals = new Float32Array(vertices.length);
    for (let i = 0; i < indices.length; i += 3) {
      const i1 = indices[i] * 3;
      const i2 = indices[i + 1] * 3;
      const i3 = indices[i + 2] * 3;

      const v1 = vec3.fromValues(vertices[i1], vertices[i1 + 1], vertices[i1 + 2]);
      const v2 = vec3.fromValues(vertices[i2], vertices[i2 + 1], vertices[i2 + 2]);
      const v3 = vec3.fromValues(vertices[i3], vertices[i3 + 1], vertices[i3 + 2]);

      const normal = vec3.create();
      vec3.cross(normal, vec3.sub(vec3.create(), v2, v1), vec3.sub(vec3.create(), v3, v1));
      vec3.normalize(normal, normal);

      for (let j = 0; j < 3; j++) {
        const idx = indices[i + j] * 3;
        normals[idx] += normal[0];
        normals[idx + 1] += normal[1];
        normals[idx + 2] += normal[2];
      }
    }

    // Normalize normals
    for (let i = 0; i < normals.length; i += 3) {
      const normal = vec3.fromValues(normals[i], normals[i + 1], normals[i + 2]);
      vec3.normalize(normal, normal);
      normals[i] = normal[0];
      normals[i + 1] = normal[1];
      normals[i + 2] = normal[2];
    }

    return {
      vertices: vertices,
      normals: normals,
      indices: indices,
      vertexCount: indices.length
    };
  }

  initBuffers(gl) {
    this.buffers = {
      position: gl.createBuffer(),
      normal: gl.createBuffer(),
      indices: gl.createBuffer(),
      vertexCount: this.geometry.indices.length
    };

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position);
    gl.bufferData(gl.ARRAY_BUFFER, this.geometry.vertices, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.normal);
    gl.bufferData(gl.ARRAY_BUFFER, this.geometry.normals, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.geometry.indices, gl.STATIC_DRAW);
  }

  update(deltaTime) {
    // Fast movement
    vec3.scaleAndAdd(this.position, this.position, this.velocity, deltaTime * 1.3);

    // Rotation
    this.rotationAngle += this.rotationSpeed * deltaTime * 60;

    // Reset logic
    const currentTime = performance.now();
    if (vec3.length(this.position) > 6000 || (currentTime - this.spawnTime) > 20000) {
      this.position = vec3.fromValues(
        (Math.random() - 0.5) * 3000,
        (Math.random() - 0.5) * 3000,
        (Math.random() - 0.5) * 3000
      );

      const speed = 120 + Math.random() * 180;
      this.velocity = vec3.fromValues(
        (Math.random() - 0.5) * speed,
        (Math.random() - 0.5) * speed * 0.2,
        (Math.random() - 0.5) * speed
      );

      this.spawnTime = currentTime;
    }
  }

  render(gl, program, camera) {
    if (!this.buffers) this.initBuffers(gl);

    const modelMatrix = mat4.create();
    mat4.translate(modelMatrix, modelMatrix, this.position);
    mat4.scale(modelMatrix, modelMatrix, [this.size, this.size, this.size]);
    mat4.rotate(modelMatrix, modelMatrix, this.rotationAngle, this.rotationAxis);

    const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
    const uColor = gl.getUniformLocation(program, "uColor");

    gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);
    gl.uniform3fv(uColor, this.color);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position);
    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aPosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.normal);
    const aNormal = gl.getAttribLocation(program, "aNormal");
    gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aNormal);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.indices);
    gl.drawElements(gl.TRIANGLES, this.buffers.vertexCount, gl.UNSIGNED_SHORT, 0);
  }
}