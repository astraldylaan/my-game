<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Mini Minecraft Optimizado</title>
<style>
  body { margin:0; overflow:hidden; }
  canvas { display:block; }
  #instructions {
    position: absolute;
    top: 10px; left: 10px;
    color: white;
    font-family: Arial, sans-serif;
    background: rgba(0,0,0,0.5);
    padding: 10px;
    border-radius: 5px;
  }
</style>
</head>
<body>
<div id="instructions">
  Click para controlar. WASD para moverte, SPACE para saltar, CLICK para agregar bloque, SHIFT+CLICK para quitar bloque.
</div>
<script src="https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.158.0/examples/js/controls/PointerLockControls.js"></script>
<script>
// ====== Escena y cámara ======
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
camera.position.y = 2;

// ====== Render ======
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// ====== Luz ======
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(10,20,10);
scene.add(light);
scene.add(new THREE.AmbientLight(0x888888));

// ====== Controles FPS ======
const controls = new THREE.PointerLockControls(camera, document.body);
document.body.addEventListener('click', () => controls.lock());

// ====== Variables del jugador ======
const player = {
    velocity: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    speed: 0.15,
    canJump: false
};
const keys = {};
document.addEventListener('keydown', e => keys[e.code]=true);
document.addEventListener('keyup', e => keys[e.code]=false);

// ====== Terreno por chunks ======
const chunkSize = 16;
const world = {};
const blockSize = 1;

function createBlock(x,y,z,color=0x228B22){
    const geometry = new THREE.BoxGeometry(blockSize,blockSize,blockSize);
    const material = new THREE.MeshStandardMaterial({color});
    const cube = new THREE.Mesh(geometry,material);
    cube.position.set(x+0.5,y+0.5,z+0.5);
    cube.userData.isBlock = true;
    scene.add(cube);
    return cube;
}

function generateChunk(cx, cz){
    const chunkKey = `${cx},${cz}`;
    if(world[chunkKey]) return;
    world[chunkKey] = [];

    for(let x=0;x<chunkSize;x++){
        for(let z=0;z<chunkSize;z++){
            const height = Math.floor(Math.random()*3)+1;
            for(let y=0;y<height;y++){
                const block = createBlock(cx*chunkSize+x, y, cz*chunkSize+z);
                world[chunkKey].push(block);
            }
        }
    }
}

// ====== Generación inicial ======
function generateWorldAroundPlayer(){
    const playerChunkX = Math.floor(camera.position.x / chunkSize);
    const playerChunkZ = Math.floor(camera.position.z / chunkSize);

    for(let dx=-1; dx<=1; dx++){
        for(let dz=-1; dz<=1; dz++){
            generateChunk(playerChunkX+dx, playerChunkZ+dz);
        }
    }
}

// ====== Colisiones simples ======
function checkCollision(pos){
    const radius = 0.3;
    for(let key in world){
        for(let block of world[key]){
            const minX = block.position.x - 0.5 - radius;
            const maxX = block.position.x + 0.5 + radius;
            const minY = block.position.y - 0.5;
            const maxY = block.position.y + 0.5;
            const minZ = block.position.z - 0.5 - radius;
            const maxZ = block.position.z + 0.5 + radius;
            if(pos.x >= minX && pos.x <= maxX &&
               pos.y >= minY && pos.y <= maxY &&
               pos.z >= minZ && pos.z <= maxZ){
                return true;
            }
        }
    }
    return false;
}

// ====== Interacción bloques ======
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
document.addEventListener('mousedown', (e)=>{
    raycaster.setFromCamera({x:0,y:0}, camera);
    const intersects = raycaster.intersectObjects(scene.children);
    if(intersects.length>0){
        const hit = intersects[0];
        const pos = hit.object.position.clone();
        if(e.shiftKey){ // quitar bloque
            scene.remove(hit.object);
        } else { // agregar bloque encima
            const normal = hit.face.normal;
            const newBlock = createBlock(pos.x+normal.x, pos.y+normal.y, pos.z+normal.z);
        }
    }
});

// ====== Loop principal ======
const gravity = 0.01;
function animate(){
    requestAnimationFrame(animate);

    generateWorldAroundPlayer();

    // Movimiento
    player.direction.set(0,0,0);
    if(keys['KeyW']) player.direction.z = -1;
    if(keys['KeyS']) player.direction.z = 1;
    if(keys['KeyA']) player.direction.x = -1;
    if(keys['KeyD']) player.direction.x = 1;
    player.direction.normalize();

    player.velocity.x = player.direction.x * player.speed;
    player.velocity.z = player.direction.z * player.speed;
    player.velocity.y -= gravity;

    const nextPos = camera.position.clone().add(player.velocity);
    if(!checkCollision(new THREE.Vector3(nextPos.x, camera.position.y, nextPos.z))){
        controls.moveRight(player.velocity.x);
        controls.moveForward(player.velocity.z);
    }
    // Colisión vertical
    const posY = camera.position.y + player.velocity.y;
    if(!checkCollision(new THREE.Vector3(camera.position.x,posY,camera.position.z))){
        camera.position.y += player.velocity.y;
        player.canJump = false;
    } else {
        player.velocity.y = 0;
        player.canJump = true;
    }

    if(keys['Space'] && player.canJump){
        player.velocity.y = 0.2;
        player.canJump = false;
    }

    renderer.render(scene, camera);
}

animate();

// ====== Ajuste de ventana ======
window.addEventListener('resize', ()=>{
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
</script>
</body>
</html>
