precision mediump float;
varying vec4 vColor;

void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    
    if (dist > 0.5) discard;
    
    // Create circular gradient
    float falloff = 1.0 - smoothstep(0.3, 0.5, dist);
    
    // Core is brighter white/yellow
    vec3 coreColor = mix(vec3(1.0, 0.9, 0.5), vColor.rgb, 0.7);
    
    gl_FragColor = vec4(coreColor * falloff, vColor.a * falloff);
}