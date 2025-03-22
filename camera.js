/**
 * Camera is the point of view of the user
 * The movements are done to feel like a space shuttle
 * It can be moved around in the world by using these controls:
 *  - Space: accelerate forward
 *  - W/A/S/D: turn up/left/down/right
 */
class Camera {
  static ACCELERATION = 5; // units per second squared
  static MAX_SPEED = 10; // units per second
  static ROTATION_SPEED = Math.PI / 6; // radians per second
  static ROLL_SPEED = Math.PI / 2; // radians per second
  static MAX_ROLL = Math.PI / 4; // radians

  // Position of the third person camera relative to the first person camera
  // where x/y/z = direction/up/right
  static THIRD_PERSON_POSITION = glMatrix.vec3.fromValues(-10, 10, 0);

  constructor() {
    this.position = glMatrix.vec3.fromValues(0, 0, 0);
    this.direction = glMatrix.vec3.fromValues(0, 0, -1);
    this.up = glMatrix.vec3.fromValues(0, 1, 0);
    this.roll = 0;
    this.speed = 0;
    this.thirdPerson = false;
  }

  /**
   * @returns the uniform view matrix to transform world space coordinates into camera space coordinates
   */
  getViewMatrix() {
    const viewMatrix = glMatrix.mat4.create();
    const lookAt = glMatrix.vec3.create();
    glMatrix.vec3.add(lookAt, this.position, this.direction);
    glMatrix.mat4.lookAt(viewMatrix, this.position, lookAt, this.up);
    glMatrix.mat4.rotate(viewMatrix, viewMatrix, this.roll, this.direction);

    return viewMatrix;
  }

  /**
   * @param gl the webGL context
   * @param program the shader program for objects that don't move relative to the camera (e.g. the space shuttle)
   *    this method will update the uniform camera model matrix with either 
   *    the identity matrix (1st person) or a translation matrix (3rd person)
   */
  toggleThirdPerson(gl, program) {
    const worldTranslation = glMatrix.vec3.create(); // equivalent translation in world coordinates
    const right = glMatrix.vec3.create();
    glMatrix.vec3.cross(right, this.up, this.direction);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, this.direction, Camera.THIRD_PERSON_POSITION[0]);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, this.up, Camera.THIRD_PERSON_POSITION[1]);
    glMatrix.vec3.scaleAndAdd(worldTranslation, worldTranslation, right, Camera.THIRD_PERSON_POSITION[2]);

    const inverseTranslation = glMatrix.vec3.create();
    glMatrix.vec3.negate(inverseTranslation, worldTranslation)

    const cameraMatrix = glMatrix.mat4.create();
    const objectMatrix = glMatrix.mat4.create();

    if (this.thirdPerson) {
      // back to first person
      // object matrix is just identity so don't need to set it here
      glMatrix.mat4.fromTranslation(cameraMatrix, inverseTranslation);
    } else {
      // go to third person
      glMatrix.mat4.fromTranslation(cameraMatrix, worldTranslation);
      glMatrix.mat4.fromTranslation(objectMatrix, inverseTranslation);
    }

    const u_camera_model_matrix = gl.getUniformLocation(program, "u_camera_model_matrix");
    if (u_camera_model_matrix < 0) {
      console.error("error getting u_camera_model_matrix location when toggling third person");
    }

    glMatrix.vec3.transformMat4(this.position, this.position, cameraMatrix);
    gl.uniformMatrix4fv(u_camera_model_matrix, false, objectMatrix);

    this.thirdPerson = !this.thirdPerson;
  }

  /**
   * @param deltaTime the time in seconds
   * @param keyPressed is an object with fields "w", "a", "s", "d", " " and boolean values
   */
  update(deltaTime, keysPressed) {
    const displacement = glMatrix.vec3.create();
    glMatrix.vec3.scale(displacement, this.direction, this.speed * deltaTime);
    glMatrix.vec3.add(this.position, this.position, displacement);

    // space means we are accelerating
    if (keysPressed[" "]) {
      this.speed = Math.min(Camera.MAX_SPEED, this.speed + Camera.ACCELERATION * deltaTime);
    } else if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - Camera.ACCELERATION * deltaTime);
    }

    const rotationDelta = Camera.ROTATION_SPEED * (this.speed / Camera.MAX_SPEED) * deltaTime;
    const quaternion = glMatrix.quat.create();
    const right = glMatrix.vec3.create();
    glMatrix.vec3.cross(right, this.up, this.direction);

    // up
    if (keysPressed.w) {
      glMatrix.quat.setAxisAngle(quaternion, right, -rotationDelta);
      glMatrix.vec3.transformQuat(this.direction, this.direction, quaternion);
      glMatrix.vec3.transformQuat(this.up, this.up, quaternion);
    }
    // down
    if (keysPressed.s) {
      glMatrix.quat.setAxisAngle(quaternion, right, rotationDelta);
      glMatrix.vec3.transformQuat(this.direction, this.direction, quaternion);
      glMatrix.vec3.transformQuat(this.up, this.up, quaternion);
    }

    // left
    if (keysPressed.a) {
      glMatrix.quat.setAxisAngle(quaternion, this.up, rotationDelta);
      glMatrix.vec3.transformQuat(this.direction, this.direction, quaternion);
      this.roll = Math.min(Camera.MAX_ROLL, this.roll + Camera.ROLL_SPEED * deltaTime);
    }
    // right
    if (keysPressed.d) {
      glMatrix.quat.setAxisAngle(quaternion, this.up, -rotationDelta);
      glMatrix.vec3.transformQuat(this.direction, this.direction, quaternion);
      this.roll = Math.max(-Camera.MAX_ROLL, this.roll - Camera.ROLL_SPEED * deltaTime);
    }

    // if a xor d are pressed, go back to 0 roll (only if the shuttle is moving)
    if (keysPressed[" "] && (!keysPressed.a && !keysPressed.d || keysPressed.a && keysPressed.d) && this.roll !== 0) {
      if (this.roll > 0) {
        this.roll = Math.max(0, this.roll - Camera.ROLL_SPEED * deltaTime);
      } else {
        this.roll = Math.min(0, this.roll + Camera.ROLL_SPEED * deltaTime);
      }
    }
  }
}