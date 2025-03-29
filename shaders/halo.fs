// halo.frag
precision mediump float;

varying vec3 vNormal;
varying vec3 vPosition;
uniform float uTime;

void main() {
    // Fresnel effect
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.0);
    
    // Pulsing effect
    float pulse = 0.7 + 0.3 * sin(uTime * 4.0);
    
    // Color with radial gradient
    vec3 haloColor = mix(vec3(0.3, 0.5, 1.0), vec3(0.8, 0.9, 1.0), fresnel);
    
    // Final color with transparency
    gl_FragColor = vec4(haloColor * pulse, fresnel * 0.4);
}