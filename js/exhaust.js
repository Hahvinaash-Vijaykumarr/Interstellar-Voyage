
class Exhaust {
  /**
   * 
   * @param {glMatrix.vec3} offset position of the exhaust relative to the position of the shuttle
   */
  constructor(offset) {
    this.particles = [];

    this.modelMatrix = glMatrix.mat4.create();
    //glMatrix.mat4.fromTranslation(this.modelMatrix, offset);
    this.offset = offset;

    this.buffer = gl.createBuffer();
    this.isCreating = false;
  }

  // toggle the creation of new particles
  setCreate(isCreating) {
    this.isCreating = isCreating;
  }

  render(camera) {
    const currentPosition = glMatrix.vec3.clone(camera.shuttlePosition);
    const worldTranslation = glMatrix.vec3.create(); // equivalent translation to offset in world coordinates
    const right = glMatrix.vec3.create();
    glMatrix.vec3.cross(right, camera.shuttleUp, camera.shuttleDirection);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, right, this.offset[0]);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, camera.shuttleUp, this.offset[1]);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, camera.shuttleDirection, this.offset[2]);
    glMatrix.vec3.add(currentPosition, currentPosition, worldTranslation);

    if (this.isCreating) {
      // create new
      for (let _ = 0; _ < 100; _++) {
        const r = Math.cbrt(Math.random()) * 1.5;
        const theta = Math.acos(2 * Math.random() - 1);
        const phi = Math.random() * 2 * Math.PI;

        const dX = r * Math.sin(theta) * Math.cos(phi);
        const dY = r * Math.sin(theta) * Math.sin(phi);
        const dZ = r * Math.cos(theta);

        this.particles.push(currentPosition[0] + dX, currentPosition[1] + dY, currentPosition[2] + dZ);
      }

      if (this.particles.length > 7500) {
        // remove old
        this.particles = this.particles.slice(300);
      }
    } else {
      // remove old
      this.particles = this.particles.slice(300);
    }
    gl.useProgram(program);

    // Set model matrix uniform
    const uModelMatrix = gl.getUniformLocation(program, "uModelMatrix");
    gl.uniformMatrix4fv(uModelMatrix, false, this.modelMatrix);

    const uColor = gl.getUniformLocation(program, "uColor");
    gl.uniform3fv(uColor, [1, 0.3, 0]);

    // Set up vertex attributes
    const aPosition = gl.getAttribLocation(program, "aPosition");

    // Bind vertex data
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.particles), gl.DYNAMIC_DRAW)
    gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aPosition);

    // Draw model
    gl.drawArrays(gl.POINTS, 0, this.particles.length / 3);
  }
} 