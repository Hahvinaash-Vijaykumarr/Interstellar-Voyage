precision mediump float;

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute float aSize;  // Only for stars

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTime;
uniform vec3 uColor;  // For planet color

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

void main() {
    // For planets and shuttle
    if (aNormal != vec3(0.0)) {
        gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
        vNormal = mat3(uModelMatrix) * aNormal;
        vColor = uColor;  // Use the uniform color
        vSize = 0.0;     // Mark as not a star
        return;
    }
    
    // For stars (space environment)
    gl_Position = uProjectionMatrix * uViewMatrix * vec4(aPosition, 1.0);
    vColor = vec3(1.0);  // Stars will use their own color buffer
    vSize = aSize;
    gl_PointSize = vSize;
}