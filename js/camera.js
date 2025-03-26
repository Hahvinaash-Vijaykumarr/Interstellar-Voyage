/**
 * Camera is the point of view of the user
 * The movements are done to feel like a space shuttle
 * It can be moved around in the world by using these controls:
 *  - Space: Accelerate forward
 *  - W/A/S/D: Turn up/left/down/right
 *  - V: Toggle First/Third Person View
 */

class Camera {
  static ACCELERATION = 5;
  static MAX_SPEED = 10;
  static ROTATION_SPEED = Math.PI / 6;
  static ROLL_SPEED = Math.PI / 2;
  static MAX_ROLL = Math.PI / 4;
  static ZOOM_SPEED = 0.1;
  static MIN_DISTANCE = 30;
  static MAX_DISTANCE = 200;
  static FOLLOW_DISTANCE = 80;
  static FIRST_PERSON_OFFSET = [0, 2, -2]; // x, y, z offset from shuttle center

  toggleViewMode() {
    this.isFirstPerson = !this.isFirstPerson;
    console.log(`View toggled: ${this.isFirstPerson ? "FIRST" : "THIRD"}-person`);
  }

  constructor() {
    this.position = glMatrix.vec3.fromValues(0, 50, 50);
    this.direction = glMatrix.vec3.fromValues(0, -0.707, -0.707);
    this.up = glMatrix.vec3.fromValues(0, 1, 0);
    this.roll = 0;
    this.speed = 0;
    this.isFirstPerson = false;
    this.FIRST_PERSON_OFFSET = [0, 1.5, 3]; // x, y, z (higher and further forward)

    this.shuttlePosition = glMatrix.vec3.fromValues(0, 0, 0);
    this.shuttleDirection = glMatrix.vec3.fromValues(0, 0, -1);
    this.shuttleUp = glMatrix.vec3.fromValues(0, 1, 0);

    this.orbitSpeed = 0.005;
    this.zoomDistance = 70.71;
    this.theta = -Math.PI / 4;
    this.phi = Math.PI / 4;
    this.isOrbiting = false;
    this.lastX = 0;
    this.lastY = 0;
  }

  toggleViewMode() {
    this.isFirstPerson = !this.isFirstPerson;
  }

  getViewMatrix() {
    const viewMatrix = glMatrix.mat4.create();

    if (this.isOrbiting) {
      // Orbit mode
      const orbitCenter = glMatrix.vec3.clone(this.shuttlePosition);
      const x = orbitCenter[0] + this.zoomDistance * Math.sin(this.theta) * Math.cos(this.phi);
      const y = orbitCenter[1] + this.zoomDistance * Math.sin(this.phi);
      const z = orbitCenter[2] + this.zoomDistance * Math.cos(this.theta) * Math.cos(this.phi);

      glMatrix.vec3.set(this.position, x, y, z);
      glMatrix.mat4.lookAt(viewMatrix, this.position, orbitCenter, this.up);
    } else {
      if (this.isFirstPerson) {
        // First-person view
        const eye = glMatrix.vec3.create();
        glMatrix.vec3.add(eye, this.shuttlePosition,
          glMatrix.vec3.fromValues(...Camera.FIRST_PERSON_OFFSET));

        const target = glMatrix.vec3.create();
        glMatrix.vec3.add(target, eye, this.shuttleDirection);

        glMatrix.mat4.lookAt(viewMatrix, eye, target, this.shuttleUp);
      } else {
        // Third-person view
        const backward = glMatrix.vec3.create();
        glMatrix.vec3.scale(backward, this.shuttleDirection, Camera.FOLLOW_DISTANCE);
        glMatrix.vec3.add(this.position, this.shuttlePosition, backward);

        const lookAt = glMatrix.vec3.create();
        glMatrix.vec3.add(lookAt, this.shuttlePosition, this.shuttleDirection);
        glMatrix.mat4.lookAt(viewMatrix, this.position, lookAt, this.shuttleUp);
      }
    }
    return viewMatrix;
  }

  updateShuttlePosition(deltaTime) {
    // Move shuttle - direction depends on camera mode
    const movement = glMatrix.vec3.create();
    const moveDirection = this.isFirstPerson
      ? glMatrix.vec3.clone(this.shuttleDirection) // First-person: move forward naturally
      : glMatrix.vec3.scale(glMatrix.vec3.create(), this.shuttleDirection, -1); // Third-person: move backward

    glMatrix.vec3.scale(movement, moveDirection, this.speed * deltaTime);
    glMatrix.vec3.add(this.shuttlePosition, this.shuttlePosition, movement);
  }

  handleMouseDown(x, y, button) {
    if (button === 2) {
      this.isOrbiting = true;
      this.lastX = x;
      this.lastY = y;
    }
  }

  handleMouseMove(x, y) {
    if (this.isOrbiting) {
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      this.theta -= dx * this.orbitSpeed;
      this.phi -= dy * this.orbitSpeed;
      this.phi = Math.max(0.1, Math.min(Math.PI - 0.1, this.phi));
      this.lastX = x;
      this.lastY = y;
    }
  }

  handleMouseUp() {
    this.isOrbiting = false;
  }

  handleWheel(deltaY) {
    this.zoomDistance += deltaY * Camera.ZOOM_SPEED;
    this.zoomDistance = Math.max(Camera.MIN_DISTANCE, Math.min(Camera.MAX_DISTANCE, this.zoomDistance));
  }

  update(deltaTime, keysPressed) {
    // Thrust control
    if (keysPressed[" "]) {
      this.speed = Math.min(Camera.MAX_SPEED, this.speed + Camera.ACCELERATION * deltaTime);
    } else if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - Camera.ACCELERATION * deltaTime);
    }

    // Rotation
    const rotationDelta = Camera.ROTATION_SPEED * (this.speed / Camera.MAX_SPEED) * deltaTime;
    const quaternion = glMatrix.quat.create();
    const right = glMatrix.vec3.create();
    glMatrix.vec3.cross(right, this.shuttleUp, this.shuttleDirection);

    if (keysPressed.w) {
      glMatrix.quat.setAxisAngle(quaternion, right, rotationDelta);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      glMatrix.vec3.transformQuat(this.shuttleUp, this.shuttleUp, quaternion);
    }
    if (keysPressed.s) {
      glMatrix.quat.setAxisAngle(quaternion, right, -rotationDelta);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      glMatrix.vec3.transformQuat(this.shuttleUp, this.shuttleUp, quaternion);
    }
    if (keysPressed.a) {
      glMatrix.quat.setAxisAngle(quaternion, this.shuttleUp, rotationDelta);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      this.roll = Math.min(Camera.MAX_ROLL, this.roll + Camera.ROLL_SPEED * deltaTime);
    }
    if (keysPressed.d) {
      glMatrix.quat.setAxisAngle(quaternion, this.shuttleUp, -rotationDelta);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      this.roll = Math.max(-Camera.MAX_ROLL, this.roll - Camera.ROLL_SPEED * deltaTime);
    }

    // Update shuttle position
    this.updateShuttlePosition(deltaTime);
  }
}