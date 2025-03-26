class ModelLoader {
    constructor(modelPath) {
        this.modelPath = modelPath;
        this.vertices = [];
        this.normals = [];
        this.indices = [];
    }

    load(callback) {
        const loader = new THREE.OBJLoader();
        loader.load(
            this.modelPath,
            (object) => {
                this.processObject(object);
                callback({
                    vertices: new Float32Array(this.vertices),
                    normals: new Float32Array(this.normals),
                    indices: new Uint16Array(this.indices),
                    vertexCount: this.indices.length || this.vertices.length / 3
                });
            },
            (xhr) => console.log(`${(xhr.loaded / xhr.total * 100)}% loaded`),
            (error) => console.error('Error loading model:', error)
        );
    }

    processObject(object) {
        object.traverse((child) => {
            if (child.isMesh) {
                const geometry = child.geometry;
                geometry.computeVertexNormals();

                const position = geometry.getAttribute('position');
                for (let i = 0; i < position.count; i++) {
                    this.vertices.push(position.getX(i), position.getY(i), position.getZ(i));
                }

                const normal = geometry.getAttribute('normal');
                if (normal) {
                    for (let i = 0; i < normal.count; i++) {
                        this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
                    }
                }

                const index = geometry.getIndex();
                if (index) {
                    for (let i = 0; i < index.count; i++) {
                        this.indices.push(index.getX(i));
                    }
                } else {
                    for (let i = 0; i < position.count; i++) {
                        this.indices.push(i);
                    }
                }
            }
        });
    }
}