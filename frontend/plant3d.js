
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// ==========================================
// 1. CONTAINER
// ==========================================

const container = document.getElementById("bean-3d");

if (!container) {
    console.error("Container #bean-3d tidak ditemukan.");
} else {
    initBeanPlant();
}

function initBeanPlant() {

    // ==========================================
    // 2. SCENE
    // ==========================================

    const scene = new THREE.Scene();

    // ==========================================
    // 3. CAMERA
    // ==========================================

    const camera = new THREE.PerspectiveCamera(
        35,
        1,
        0.1,
        100
    );

    camera.position.set(0, 0.2, 5);
    camera.lookAt(0, 0.1, 0);

    // ==========================================
    // 4. RENDERER
    // ==========================================

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    renderer.setClearColor(0x000000, 0);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    container.appendChild(renderer.domElement);

    // ==========================================
    // 5. LIGHTING
    // ==========================================

    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.8
    );

    scene.add(ambientLight);

    const sunlight = new THREE.DirectionalLight(
        0xffffff,
        2.2
    );

    sunlight.position.set(3, 5, 4);
    scene.add(sunlight);

    const fillLight = new THREE.DirectionalLight(
        0xd8efc5,
        1.3
    );

    fillLight.position.set(-4, 2, -3);
    scene.add(fillLight);

    // ==========================================
    // 6. PLANT GROUP
    // ==========================================

    const plant = new THREE.Group();

    scene.add(plant);

    // ==========================================
    // 7. MATERIALS
    // ==========================================

    const stemMaterial = new THREE.MeshStandardMaterial({
        color: 0x527d37,
        roughness: 0.8
    });

    const leafMaterial = new THREE.MeshStandardMaterial({
        color: 0x70a943,
        side: THREE.DoubleSide,
        roughness: 0.75
    });

    const leafMaterialLight = new THREE.MeshStandardMaterial({
        color: 0x9acb65,
        side: THREE.DoubleSide,
        roughness: 0.7
    });

    const veinMaterial = new THREE.MeshStandardMaterial({
        color: 0x426b30,
        roughness: 0.8
    });

    const podMaterial = new THREE.MeshStandardMaterial({
        color: 0x76ad3d,
        roughness: 0.7
    });

    // ==========================================
    // 8. STEM FUNCTION
    // ==========================================

    function createStem(points, radius = 0.025) {

        const curve = new THREE.CatmullRomCurve3(
            points.map(point =>
                new THREE.Vector3(
                    point[0],
                    point[1],
                    point[2]
                )
            )
        );

        const geometry = new THREE.TubeGeometry(
            curve,
            32,
            radius,
            8,
            false
        );

        const stem = new THREE.Mesh(
            geometry,
            stemMaterial
        );

        plant.add(stem);
    }

    // ==========================================
    // 9. LEAF FUNCTION
    // ==========================================

    function createLeaf(
        x,
        y,
        z,
        rotation,
        scale = 1,
        light = false
    ) {

        const shape = new THREE.Shape();

        shape.moveTo(0, 0);

        shape.quadraticCurveTo(
            0.45, 0.45,
            1, 0
        );

        shape.quadraticCurveTo(
            0.45, -0.45,
            0, 0
        );

        const geometry = new THREE.ShapeGeometry(
            shape,
            24
        );

        const leaf = new THREE.Mesh(
            geometry,
            light ? leafMaterialLight : leafMaterial
        );

        leaf.position.set(x, y, z);

        leaf.rotation.set(
            rotation[0],
            rotation[1],
            rotation[2]
        );

        leaf.scale.set(
            scale,
            scale,
            scale
        );

        plant.add(leaf);

        // Tulang daun utama
        const veinCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0.015),
            new THREE.Vector3(0.45, 0, 0.015),
            new THREE.Vector3(0.95, 0, 0.015)
        ]);

        const vein = new THREE.Mesh(
            new THREE.TubeGeometry(
                veinCurve,
                16,
                0.009,
                5,
                false
            ),
            veinMaterial
        );

        vein.position.copy(leaf.position);
        vein.rotation.copy(leaf.rotation);
        vein.scale.set(scale, scale, scale);

        plant.add(vein);
    }

    // ==========================================
    // 10. MAIN STEM
    // ==========================================

    createStem([
        [0, -1.25, 0],
        [-0.08, -0.65, 0],
        [0.08, 0.0, 0],
        [0.04, 0.65, 0],
        [0.2, 1.25, 0]
    ], 0.035);

    // ==========================================
    // 11. SIDE BRANCHES
    // ==========================================

    createStem([
        [-0.04, -0.45, 0],
        [-0.45, -0.05, 0],
        [-0.9, 0.2, 0.05]
    ], 0.018);

    createStem([
        [0.05, 0.15, 0],
        [0.48, 0.45, 0],
        [0.95, 0.58, 0]
    ], 0.018);

    createStem([
        [0.12, 0.7, 0],
        [-0.35, 0.95, 0.05],
        [-0.75, 1.12, 0.05]
    ], 0.018);

    createStem([
        [0.14, 0.95, 0],
        [0.45, 1.2, 0],
        [0.55, 1.45, 0]
    ], 0.015);

    // ==========================================
    // 12. LEAVES
    // ==========================================

    createLeaf(
        -0.95, 0.18, 0.08,
        [0, 0, 0.1], 0.9
    );

    createLeaf(
        -0.5, -0.05, 0.12,
        [0, 0, 2.9], 0.8, true
    );

    createLeaf(
        0.55, 0.48, 0.08,
        [0, 0, 0.1], 0.85, true
    );

    createLeaf(
        0.8, 0.55, 0.12,
        [0, 0, 3], 0.75
    );

    createLeaf(
        -0.75, 1.05, 0.08,
        [0, 0, 0.1], 0.75, true
    );

    createLeaf(
        -0.35, 0.9, 0.12,
        [0, 0, 3], 0.7
    );

    createLeaf(
        0.15, 1.1, 0.1,
        [0, 0, 0.2], 0.7
    );

    createLeaf(
        0.4, 0.95, 0.12,
        [0, 0, 3], 0.7, true
    );

    // ==========================================
    // 13. BEAN PODS
    // ==========================================

    function createPod(x, y, z, rotation, scale) {

        const geometry = new THREE.CapsuleGeometry(
            0.065,
            0.55,
            6,
            12
        );

        const pod = new THREE.Mesh(
            geometry,
            podMaterial
        );

        pod.position.set(x, y, z);

        pod.rotation.set(
            rotation[0],
            rotation[1],
            rotation[2]
        );

        pod.scale.set(
            scale,
            scale,
            scale
        );

        plant.add(pod);
    }

    createPod(
        0.48, -0.15, 0.18,
        [0, 0, -0.6], 1
    );

    createPod(
        -0.65, 0.35, 0.18,
        [0, 0, 0.7], 0.85
    );

    createPod(
        0.48, 0.65, 0.18,
        [0, 0, -0.4], 0.8
    );

    // ==========================================
    // 14. PLANT POSITION
    // ==========================================

    plant.position.set(0, -0.05, 0);
    plant.scale.set(0.9, 0.9, 0.9);

    // ==========================================
    // 15. ORBIT CONTROLS
    // ==========================================

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    controls.enableZoom = false;
    controls.enablePan = false;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

    controls.target.set(0, 0.1, 0);

    controls.minPolarAngle = Math.PI / 3;
    controls.maxPolarAngle = Math.PI * 2 / 3;

    // ==========================================
    // 16. RESPONSIVE
    // ==========================================

    function resizePlant() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(
        resizePlant
    );

    resizeObserver.observe(container);

    resizePlant();

    // ==========================================
    // 17. ANIMATION
    // ==========================================

    function animate() {

        requestAnimationFrame(animate);

        controls.update();

        renderer.render(scene, camera);
    }

    animate();

    console.log("Tanaman buncis 3D berhasil dijalankan.");
}
