/**
 * Camera is the point of view of the user
 * The movements are done to feel like a space shuttle
 * It can be moved around in the world by using these controls:
 *  - Space: accelerate forward
 *  - W/A/S/D: turn up/left/down/right
 *  - V: toggle between first-person and third-person view
 */
class Camera {
  static ACCELERATION = 50; // units per second squared
  static MAX_SPEED = 100; // units per second
  static ROTATION_SPEED = Math.PI / 6; // radians per second
  static ROLL_SPEED = Math.PI / 2; // radians per second
  static MAX_ROLL = Math.PI / 4; // radians

  // Position offset for first-person view relative to shuttle center [x, y, z]
  static FIRST_PERSON_OFFSET = [0, 1.5, 3];
  // Distance for third-person follow camera behind the shuttle
  static FOLLOW_DISTANCE = 80;

  constructor() {
    // Shuttle properties (core movement logic)
    this.shuttlePosition = glMatrix.vec3.fromValues(0, 0, 0);
    this.shuttleDirection = glMatrix.vec3.fromValues(0, 0, -1);
    this.shuttleUp = glMatrix.vec3.fromValues(0, 1, 0);
    this.roll = 0;
    this.speed = 0;

    // Camera state
    this.isFirstPerson = false;
    this.position = glMatrix.vec3.fromValues(0, 50, 50); // Initial camera position
    this.direction = glMatrix.vec3.fromValues(0, -0.707, -0.707); // Initial camera direction
  }

  /**
   * Toggles between first-person and third-person view modes
   */
  toggleViewMode() {
    this.isFirstPerson = !this.isFirstPerson;
  }

  /**
   * @returns the uniform view matrix to transform world space coordinates into camera space coordinates
   */
  getViewMatrix() {
    const viewMatrix = glMatrix.mat4.create();

    if (this.isFirstPerson) {
      // First-person view - camera is positioned in-front of the shuttle with an offset
      const eye = glMatrix.vec3.create();
      glMatrix.vec3.add(eye, this.shuttlePosition,
        glMatrix.vec3.fromValues(...Camera.FIRST_PERSON_OFFSET));

      const target = glMatrix.vec3.create();
      glMatrix.vec3.add(target, eye, this.shuttleDirection);

      glMatrix.mat4.lookAt(viewMatrix, eye, target, this.shuttleUp);
    } else {
      // Third-person view - camera follows behind the shuttle
      const backward = glMatrix.vec3.create();
      glMatrix.vec3.scale(backward, this.shuttleDirection, Camera.FOLLOW_DISTANCE);
      const cameraPosition = glMatrix.vec3.create();
      glMatrix.vec3.add(cameraPosition, this.shuttlePosition, backward);

      const lookAt = glMatrix.vec3.create();
      glMatrix.vec3.add(lookAt, this.shuttlePosition, this.shuttleDirection);
      glMatrix.mat4.lookAt(viewMatrix, cameraPosition, lookAt, this.shuttleUp);
    }

    return viewMatrix;
  }

  /**
 * Updates the shuttle's position based on current speed and direction
 * @param {number} deltaTime - time in seconds since last update
 */
  updateShuttlePosition(deltaTime) {
    const movement = glMatrix.vec3.create();
    // For first-person view, we need to invert the movement direction
    const direction = this.isFirstPerson
      ? glMatrix.vec3.scale(glMatrix.vec3.create(), this.shuttleDirection, -1)
      : this.shuttleDirection;

    glMatrix.vec3.scale(movement, direction, -this.speed * deltaTime);
    glMatrix.vec3.add(this.shuttlePosition, this.shuttlePosition, movement);
  }

  /**
   * Updates camera and shuttle state based on user input
   * @param {number} deltaTime - time in seconds since last update
   * @param {Object} keysPressed - object with boolean fields for each control key
   */
  update(deltaTime, keysPressed) {
    // Handle acceleration/deceleration
    if (keysPressed[" "]) {
      this.speed = Math.min(Camera.MAX_SPEED, this.speed + Camera.ACCELERATION * deltaTime);
    } else if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - Camera.ACCELERATION * deltaTime);
    }

    // Handle rotation
    const rotationDelta = Camera.ROTATION_SPEED * (this.speed / Camera.MAX_SPEED) * deltaTime;
    const quaternion = glMatrix.quat.create();
    const right = glMatrix.vec3.create();
    glMatrix.vec3.cross(right, this.shuttleUp, this.shuttleDirection);

    // Pitch up/down (W/S keys)
    if (keysPressed.w) {
      // For first-person, we want W to pitch up (negative rotation)
      // For third-person, we want W to pitch up (positive rotation)
      const effectiveRotation = this.isFirstPerson ? -rotationDelta : rotationDelta;
      glMatrix.quat.setAxisAngle(quaternion, right, effectiveRotation);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      glMatrix.vec3.transformQuat(this.shuttleUp, this.shuttleUp, quaternion);
    }
    if (keysPressed.s) {
      // For first-person, we want S to pitch down (positive rotation)
      // For third-person, we want S to pitch down (negative rotation)
      const effectiveRotation = this.isFirstPerson ? rotationDelta : -rotationDelta;
      glMatrix.quat.setAxisAngle(quaternion, right, effectiveRotation);
      glMatrix.vec3.transformQuat(this.shuttleDirection, this.shuttleDirection, quaternion);
      glMatrix.vec3.transformQuat(this.shuttleUp, this.shuttleUp, quaternion);
    }

    // Yaw left/right (A/D keys) with roll effect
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

    // Update shuttle position based on current movement
    this.updateShuttlePosition(deltaTime);
  }
}