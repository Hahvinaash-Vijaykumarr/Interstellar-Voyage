precision mediump float;

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;  // Now using color attribute for stars too
attribute float aSize;

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uShuttleColor;

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

void main() {
    // For planets and shuttle
    if (aNormal != vec3(0.0)) {
        gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
        vNormal = mat3(uModelMatrix) * aNormal;
        vColor = (length(uColor) > 0.0) ? uColor : uShuttleColor;
        vSize = 0.0;
        return;
    }
    
    // For stars
    gl_Position = uProjectionMatrix * uViewMatrix * vec4(aPosition, 1.0);
    vColor = aColor;  // Pass through the star's color
    vSize = aSize * (1.0 + 0.1 * sin(uTime * 2.0 + aPosition.x * 0.01));
    gl_PointSize = vSize;
}