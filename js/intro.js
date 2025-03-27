class IntroAnimation {
    constructor(camera, shuttlePosition, shuttleDirection) {
        this.camera = camera;
        this.shuttlePosition = shuttlePosition;
        this.shuttleDirection = shuttleDirection;
        this.duration = 3500; // 3.5 second intro
        this.startTime = null;
    }

    start() {
        this.startTime = performance.now();

        // Create main container
        const container = document.createElement('div');
        container.id = 'intro-container';
        container.style.position = 'fixed';
        container.style.top = '0';
        container.style.left = '0';
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.zIndex = '1000';
        document.body.appendChild(container);

        // Create top black half (will move up)
        const topBlack = document.createElement('div');
        topBlack.id = 'top-black';
        topBlack.style.position = 'absolute';
        topBlack.style.top = '0';
        topBlack.style.left = '0';
        topBlack.style.width = '100%';
        topBlack.style.height = '50%';
        topBlack.style.backgroundColor = 'black';
        topBlack.style.transition = 'transform 1s cubic-bezier(0.7, 0, 0.3, 1)';
        container.appendChild(topBlack);

        // Create bottom black half (will move down)
        const bottomBlack = document.createElement('div');
        bottomBlack.id = 'bottom-black';
        bottomBlack.style.position = 'absolute';
        bottomBlack.style.bottom = '0';
        bottomBlack.style.left = '0';
        bottomBlack.style.width = '100%';
        bottomBlack.style.height = '50%';
        bottomBlack.style.backgroundColor = 'black';
        bottomBlack.style.transition = 'transform 1s cubic-bezier(0.7, 0, 0.3, 1)';
        container.appendChild(bottomBlack);

        // Create light beam line
        const lightBeam = document.createElement('div');
        lightBeam.id = 'light-beam';
        lightBeam.style.position = 'absolute';
        lightBeam.style.top = '50%';
        lightBeam.style.left = '0';
        lightBeam.style.width = '0';
        lightBeam.style.height = '5px';
        lightBeam.style.backgroundColor = 'white';
        lightBeam.style.boxShadow = '0 0 40px 15px rgba(255, 255, 255, 0.9)';
        lightBeam.style.transition = 'width 0.8s ease-out, opacity 0.8s ease-out';
        container.appendChild(lightBeam);

        // Create "SPACE" text (above the line)
        const spaceText = document.createElement('div');
        spaceText.textContent = 'SPACE';
        spaceText.style.position = 'absolute';
        spaceText.style.top = '40%';
        spaceText.style.left = '50%';
        spaceText.style.transform = 'translate(-50%, -50%)';
        spaceText.style.color = 'white';
        spaceText.style.fontFamily = "'Orbitron', sans-serif";
        spaceText.style.fontSize = '7vw';
        spaceText.style.fontWeight = '700';
        spaceText.style.letterSpacing = '0.8em';
        spaceText.style.textShadow = '0 0 25px rgba(255, 255, 255, 0.9)';
        spaceText.style.transition = 'top 1s cubic-bezier(0.7, 0, 0.3, 1), opacity 0.8s ease-out';
        spaceText.style.marginLeft = '0.4em';
        container.appendChild(spaceText);

        // Create "TRAVEL" text (below the line)
        const travelText = document.createElement('div');
        travelText.textContent = 'TRAVEL';
        travelText.style.position = 'absolute';
        travelText.style.top = '60%';
        travelText.style.left = '50%';
        travelText.style.transform = 'translate(-50%, -50%)';
        travelText.style.color = 'white';
        travelText.style.fontFamily = "'Orbitron', sans-serif";
        travelText.style.fontSize = '7vw';
        travelText.style.fontWeight = '700';
        travelText.style.letterSpacing = '0.8em';
        travelText.style.textShadow = '0 0 25px rgba(255, 255, 255, 0.9)';
        travelText.style.transition = 'top 1s cubic-bezier(0.7, 0, 0.3, 1), opacity 0.8s ease-out';
        travelText.style.marginLeft = '0.4em';
        container.appendChild(travelText);

        // Position shuttle
        vec3.set(this.shuttlePosition, 0, 0, 0);
        vec3.set(this.shuttleDirection, 0, 0, -1);
        vec3.set(this.camera.position, 0, 15, 30);
        vec3.set(this.camera.direction, 0, -0.5, -1);

        // Animation sequence
        setTimeout(() => {
            // Draw light beam (0.8s)
            lightBeam.style.width = '100%';

            // After light beam completes (0.8s + 0.2s delay)
            setTimeout(() => {
                // Split black background and text (1s)
                topBlack.style.transform = 'translateY(-100%)';
                bottomBlack.style.transform = 'translateY(100%)';
                spaceText.style.top = '15%';
                travelText.style.top = '85%';

                // Start fade out (after split completes)
                setTimeout(() => {
                    // Fade out light beam and text (0.8s)
                    lightBeam.style.opacity = '0';
                    spaceText.style.opacity = '0';
                    travelText.style.opacity = '0';

                    // Fade out container (0.5s after previous fade)
                    setTimeout(() => {
                        container.style.transition = 'opacity 0.5s ease-out';
                        container.style.opacity = '0';

                        // Remove container after fade
                        setTimeout(() => container.remove(), 500);
                    }, 500);
                }, 800);
            }, 200);
        }, 300);
    }

    update(currentTime) {
        if (!this.startTime) return false;
        const elapsed = currentTime - this.startTime;
        return elapsed >= this.duration;
    }
}