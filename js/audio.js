class BackgroundMusic {
    constructor() {
        this.audio = new Audio();
        this.audio.loop = true;
        this.audio.volume = 0.5;
        this.isPlaying = false;
        this.userInteracted = false;

        // Add interaction listeners
        document.addEventListener('click', this.handleFirstInteraction.bind(this), { once: true });
        document.addEventListener('keydown', this.handleFirstInteraction.bind(this), { once: true });
    }

    handleFirstInteraction() {
        this.userInteracted = true;
        if (!this.isPlaying && this.audio.src) {
            this.play();
        }
    }

    load(trackUrl) {
        this.audio.src = trackUrl;
        return new Promise((resolve, reject) => {
            this.audio.addEventListener('canplaythrough', () => {
                // Try to play immediately, but don't worry if it fails
                this.play().finally(() => resolve());
            }, { once: true });
            this.audio.addEventListener('error', reject, { once: true });
        });
    }

    async play() {
        if (!this.isPlaying) {
            try {
                await this.audio.play();
                this.isPlaying = true;
            } catch (error) {
                // Will automatically retry after user interaction
                console.debug("Autoplay waiting for user interaction");
            }
        }
    }

    pause() {
        this.audio.pause();
        this.isPlaying = false;
    }

    setVolume(volume) {
        this.audio.volume = Math.min(1, Math.max(0, volume));
    }
}

// Create instance and autoplay when ready
const backgroundMusic = new BackgroundMusic();

// Start loading (replace with your actual music path)
backgroundMusic.load('./assets/space-music.mp3')
    .catch(error => console.error("Music error:", error));