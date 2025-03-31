precision mediump float;

uniform vec3 uShuttleColor;

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

uniform vec3 uColor;
uniform float uTime;

void main() {
    // Planet and Shuttle rendering (vSize will be 0.0)
    if (vSize == 0.0) {
        if (vColor == vec3(0.0)) {  // Shuttle has no inherent color
            vec3 lightDir = normalize(vec3(0.5, 1.0, 0.7));
            float diff = max(abs(dot(normalize(vNormal), lightDir)), 0.2);
            gl_FragColor = vec4(uShuttleColor * (0.3 + diff * 0.7), 1.0);
            return;
        }

        // Planet rendering
        vec3 lightDir = normalize(vec3(0.5, 1.0, 0.7));
        float diff = max(abs(dot(normalize(vNormal), lightDir)), 0.2);
        gl_FragColor = vec4(vColor * (0.3 + diff * 0.7), 1.0);
        return;
    }
    
    // Star rendering - create colorful effects
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    
    if (dist > 0.5) discard;
    
    // Create color zones
    float angle = atan(coord.y, coord.x);
    float radial = dist * 2.0;
    
    // Base colors with time-based animation
    vec3 coreColor = vColor;
    vec3 midColor = vec3(
        abs(sin(angle * 2.0 + uTime * 0.5)),
        abs(cos(angle * 3.0 - uTime * 0.3)),
        abs(sin(angle * 1.5 + uTime * 0.7))
    );
    vec3 edgeColor = vec3(
        abs(sin(angle * 4.0 - uTime * 0.2)),
        abs(cos(angle * 2.5 + uTime * 0.4)),
        abs(sin(angle * 3.0 - uTime * 0.6))
    );
    
    // Mix colors based on position
    vec3 finalColor = mix(coreColor, midColor, smoothstep(0.2, 0.5, dist));
    finalColor = mix(finalColor, edgeColor, smoothstep(0.4, 0.8, dist));
    
    // Add glow and brightness
    float glow = smoothstep(0.5, 0.0, dist);
    float twinkle = 0.8 + 0.4 * sin(uTime * 3.0 + gl_FragCoord.x * 0.01);
    
    gl_FragColor = vec4(finalColor * twinkle, glow * 1.2);
}