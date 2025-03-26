precision mediump float;

varying vec3 vNormal;
varying vec3 vColor;
varying float vSize;

uniform mediump float uTime;

void main() {
    // Shuttle rendering
    if (vNormal != vec3(0.0)) {
        vec3 lightDir = normalize(vec3(0.5, 1.0, 0.7));
        float diff = max(dot(normalize(vNormal), lightDir), 0.2);
        gl_FragColor = vec4(vColor * (0.3 + diff * 0.7), 1.0);
        return;
    }
    
    // Star rendering (bigger and brighter)
    if (vSize <= 8.0) {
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
    // Nebulae rendering (unchanged)
    else {
        vec2 coord = gl_PointCoord - vec2(0.5);
        float dist = length(coord);
        if (dist > 0.5) discard;
        
        float alpha = smoothstep(0.5, 0.3, dist);
        float pulse = 0.95 + 0.05 * sin(uTime * 0.5);
        float swirl = sin(atan(coord.y, coord.x) * 5.0 + uTime + length(coord) * 10.0) * 0.1;
        
        gl_FragColor = vec4(vColor * pulse, alpha * (0.7 + swirl));
    }
}