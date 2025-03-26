precision mediump float;

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute float aSize;

uniform mat4 uModelMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mediump float uTime;
uniform vec3 uColor;

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

void main() {
    // For planets
    if (uColor != vec3(0.0) && aNormal != vec3(0.0)) {
        gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
        vNormal = mat3(uModelMatrix) * aNormal;
        vColor = uColor;
        vSize = 0.0;
        return;
    }

    // For shuttle model
    if (aNormal != vec3(0.0)) {
        gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
        vNormal = mat3(uModelMatrix) * aNormal;
        vColor = vec3(0.7, 0.7, 0.8);
        return;
    }
    
    // For space environment
    gl_Position = uProjectionMatrix * uViewMatrix * vec4(aPosition, 1.0);
    vColor = aColor;
    
    // Enhanced twinkle effect for stars
    if (aSize < 5.0) {
        vColor *= 1.2 + 0.3 * sin(uTime * 2.5 + aPosition.x * 12.0);
    }
    
    // Size calculation with reduced attenuation for bigger stars
    if (aSize > 0.0) {
        float dist = length(aPosition);
        vSize = aSize * (120.0 / (1.0 + dist * 0.03));
        gl_PointSize = vSize;
    }
}