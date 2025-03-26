precision mediump float;

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

uniform vec3 uColor;  // For planet/shuttle coloring
uniform float uTime;

void main() {
    // Common lighting setup
    vec3 lightDir = normalize(vec3(0.5, 1.0, 0.7));
    
    // Planet and Shuttle rendering (vSize will be 0.0)
    if (vSize == 0.0) {
        // Two-sided lighting with minimum brightness
        float diff = max(abs(dot(normalize(vNormal), lightDir)), 0.2);
        gl_FragColor = vec4(vColor * (0.3 + diff * 0.7), 1.0);
        return;
    }
    
    // Star rendering (vSize > 0.0)
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    
    if (dist > 0.5) discard;
    
    // Enhanced brightness and glow
    float brightness = 1.3 + 0.4 * sin(uTime * 3.5 + gl_FragCoord.x * 0.15);
    float glow = smoothstep(0.5, 0.1, dist);
    
    // Strong core highlight
    float core = smoothstep(0.4, 0.0, dist) * 0.7;
    
    // Final color with enhanced brightness
    vec3 finalColor = vColor * (brightness + core);
    gl_FragColor = vec4(finalColor, glow);
}