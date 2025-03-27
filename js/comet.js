class Comet {
    constructor(initialPosition, direction, speed, size, color) {
      this.position = vec3.clone(initialPosition);
      this.direction = vec3.normalize(vec3.create(), direction);
      this.speed = speed * 0.001;
      this.size = size;
      this.color = color;
      this.buffers = this.createCometBuffers();
      this.trail = [];
      this.trailLength = 20;
    }
  
    createCometBuffers() {
      // Create a cone-like shape for the comet
      const vertices = [];
      const normals = [];
      const indices = [];
  
      // Head of the comet (a sphere-like shape)
      const headVertices = [];
      const headNormals = [];
      const latSegments = 16;
      const lonSegments = 16;
  
      for (let lat = 0; lat <= latSegments; lat++) {
        const theta = lat * Math.PI / latSegments;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);
  
        for (let lon = 0; lon <= lonSegments; lon++) {
          const phi = lon * 2 * Math.PI / lonSegments;
          const sinPhi = Math.sin(phi);
          const cosPhi = Math.cos(phi);
  
          const x = cosPhi * sinTheta * this.size;
          const y = cosTheta * this.size;
          const z = sinPhi * sinTheta * this.size;
  
          headVertices.push(x, y, z);
          headNormals.push(x / this.size, y / this.size, z / this.size);
        }
      }
  
      // Generate indices for the head
      for (let lat = 0; lat < latSegments; lat++) {
        for (let lon = 0; lon < lonSegments; lon++) {
          const first = lat * (lonSegments + 1) + lon;
          const second = first + lonSegments + 1;
  
          indices.push(first, second, first + 1);
          indices.push(first + 1, second, second + 1);
        }
      }
  
      return {
        head: {
          vertices: new Float32Array(headVertices),
          normals: new Float32Array(headNormals),
          indices: new Uint16Array(indices)
        }
      };
    }
  
    update(deltaTime) {
      // Move the comet
      vec3.scaleAndAdd(this.position, this.position, this.direction, this.speed * deltaTime * 0.001);
  
      // Update trail
      this.trail.unshift(vec3.clone(this.position));
      if (this.trail.length > this.trailLength) {
        this.trail.pop();
      }
    }
  
    render(gl, program, camera) {
      gl.useProgram(program);
  
      // Render comet head
      const modelMatrix = mat4.create();
      mat4.translate(modelMatrix, modelMatrix, this.position);
  
      const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
      const uColor = gl.getUniformLocation(program, "uColor");
  
      gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);
      gl.uniform3fv(uColor, this.color);
  
      // Bind and draw comet head
      gl.bindBuffer(gl.ARRAY_BUFFER, createBuffer(gl.ARRAY_BUFFER, this.buffers.head.vertices));
      const aPosition = gl.getAttribLocation(program, "aPosition");
      gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(aPosition);
  
      // Bind normals
      gl.bindBuffer(gl.ARRAY_BUFFER, createBuffer(gl.ARRAY_BUFFER, this.buffers.head.normals));
      const aNormal = gl.getAttribLocation(program, "aNormal");
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(aNormal);
  
      // Draw comet head
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, createBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.head.indices));
      gl.drawElements(gl.TRIANGLES, this.buffers.head.indices.length, gl.UNSIGNED_SHORT, 0);
  
      // Optionally render trail (you might want to add trail rendering logic)
    }
  }