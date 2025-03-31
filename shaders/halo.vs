// halo.vert
precision mediump float;

attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vPosition;

void main() {
    // Add pulsating displacement
    float displacement = 0.05 * (1.0 + sin(uTime * 3.0));
    vec3 displacedPosition = aPosition + aNormal * displacement;
    
    gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(displacedPosition, 1.0);
    vNormal = mat3(uModelMatrix) * aNormal;
    vPosition = vec3(uModelMatrix * vec4(aPosition, 1.0));
}