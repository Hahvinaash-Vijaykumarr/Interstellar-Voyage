function main() {
  const camera = new Camera();
  const keysPressed = {
    "w": false,
    "a": false,
    "s": false,
    "d": false,
    " ": false
  };

  window.addEventListener("keydown", e => {
    if (Object.keys(keysPressed).includes(e.key)) {
      keysPressed[e.key] = true;
    }

    if (e.key === "e") {
      // TODO uncomment when gl and program are defined
      // camera.toggleThirdPerson(gl, program);
    }
  });

  window.addEventListener("keyup", e => {
    if (Object.keys(keysPressed).includes(e.key)) {
      keysPressed[e.key] = false;
    }
  });

  // render loop
  let deltaTime;
  const tick = () => {
    const now = Date.now()
    deltaTime = now - lastFrame
    lastFrame = now

    // TODO uncomment when gl and u_view_matrix are defined
    // gl.uniformMatrix4fv(u_view_matrix, false, camera.getViewMatrix());
    camera.update(deltaTime / 1000, keysPressed);

    requestAnimationFrame(tick);
  }
  lastFrame = Date.now();
  tick();
}
