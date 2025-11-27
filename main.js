// RadLab 3D — Web Prototype (three.js)
let scene, camera, renderer, controls;
let particles = [];
let gammaRays = [];
let shieldBoxes = [];
let emitter;
let detectorMesh;

// Simulation settings
const settings = {
  running: false,
  type: 'alpha',
  energy: 5,
  intensity: 10
};

// Material attenuation coefficients (arbitrary for prototype)
const MATERIALS = {
  paper: {mu: 0.2, color:0xddddaa},
  aluminum: {mu: 0.8, color:0x9999cc},
  lead: {mu: 6.0, color:0x333333}
};

init();
animate();

function init(){
  const container = document.getElementById('canvas-container');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a1a);

  camera = new THREE.PerspectiveCamera(50, window.innerWidth/window.innerHeight, 0.1, 2000);
  camera.position.set(0,4,8);

  renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0,1,0);

  // Lights
  const amb = new THREE.AmbientLight(0xffffff,0.5); scene.add(amb);
  const dir = new THREE.DirectionalLight(0xffffff,0.6); dir.position.set(5,10,7); scene.add(dir);

  // Bench plane
  const benchGeo = new THREE.BoxGeometry(6,0.2,3);
  const benchMat = new THREE.MeshStandardMaterial({color:0x444466});
  const bench = new THREE.Mesh(benchGeo, benchMat); bench.position.set(0,0.1,0); scene.add(bench);

  // Emitter (sphere)
  const emG = new THREE.SphereGeometry(0.12,12,12);
  const emM = new THREE.MeshStandardMaterial({color:0xffaa33,emissive:0x663300});
  emitter = new THREE.Mesh(emG, emM); emitter.position.set(-1,0.3,0); scene.add(emitter);

  // Detector box
  const detGeo = new THREE.BoxGeometry(0.6,0.6,0.6);
  const detMat = new THREE.MeshStandardMaterial({color:0x33ff77,transparent:true,opacity:0.4});
  detectorMesh = new THREE.Mesh(detGeo, detMat); detectorMesh.position.set(1.5,0.4,0); scene.add(detectorMesh);

  // Add a few draggable shielding blocks
  addShieldBlock('paper', 0.3, 0.6, 0.02, -0.2, 0.4, -0.5);
  addShieldBlock('aluminum', 0.5, 0.6, 0.05, 0.2, 0.4, -0.2);
  addShieldBlock('lead', 0.6, 0.8, 0.08, 0.6, 0.4, 0.0);

  // Resize handler
  window.addEventListener('resize', ()=>{
    camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // UI
  document.getElementById('radType').addEventListener('change',(e)=>settings.type=e.target.value);
  const energy = document.getElementById('energy');
  energy.addEventListener('input',(e)=>{settings.energy=e.target.value; document.getElementById('energyVal').innerText=e.target.value});
  const intensity = document.getElementById('intensity');
  intensity.addEventListener('input',(e)=>{settings.intensity=e.target.value; document.getElementById('intensityVal').innerText=e.target.value});
  document.getElementById('startBtn').addEventListener('click',()=>settings.running=true);
  document.getElementById('stopBtn').addEventListener('click',()=>settings.running=false);

  // Pointer events to drag shields
  setupShieldDragging();
}

function addShieldBlock(type,w,h,t,x,y,z){
  const geo = new THREE.BoxGeometry(w,h,t);
  const mat = new THREE.MeshStandardMaterial({color:MATERIALS[type].color});
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x,y,z); mesh.userData.materialType = type; mesh.userData.mu = MATERIALS[type].mu;
  scene.add(mesh); shieldBoxes.push(mesh);
}

function setupShieldDragging(){
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let selected = null; let offset = new THREE.Vector3();

  function getIntersects(ev){
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((ev.clientX-rect.left) / rect.width) * 2 - 1;
    mouse.y = -((ev.clientY-rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    return raycaster.intersectObjects(shieldBoxes);
  }

  renderer.domElement.addEventListener('pointerdown',(ev)=>{
    const it = getIntersects(ev);
    if(it.length>0){ selected = it[0].object; controls.enabled = false; }
  });

  renderer.domElement.addEventListener('pointermove',(ev)=>{
    if(!selected) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const x = ((ev.clientX-rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY-rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera({x,y}, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0,1,0), -0.4);
    const pos = new THREE.Vector3();
    ray.ray.intersectPlane(plane, pos);
    if(pos){ selected.position.x = pos.x; selected.position.z = pos.z; }
  });

  window.addEventListener('pointerup',()=>{ selected = null; controls.enabled = true; });
}

// Simple spawn function
let lastSpawn = 0;
function spawn(dt){
  if(!settings.running) return;
  const rate = Math.max(1, settings.intensity);
  lastSpawn += dt * rate;
  while(lastSpawn > 1){
    lastSpawn -= 1;
    if(settings.type === 'alpha') spawnAlpha();
    else if(settings.type === 'beta') spawnBeta();
    else if(settings.type === 'gamma') spawnGamma();
  }
}

function spawnAlpha(){
  const dir = new THREE.Vector3(1, 0.05*(Math.random()-0.5), 0.1*(Math.random()-0.5)).normalize();
  const speed = 0.6 + settings.energy*0.04;
  const life = 0.6 + settings.energy*0.08; // short range
  const p = makeParticle(emitter.position.clone(), dir.multiplyScalar(speed), life, 0xffaa33, 'alpha');
  particles.push(p);
}

function spawnBeta(){
  const dir = new THREE.Vector3(1, 0.1*(Math.random()-0.5), 0.2*(Math.random()-0.5)).normalize();
  const speed = 1.2 + settings.energy*0.12;
  const life = 1.2 + settings.energy*0.2;
  const p = makeParticle(emitter.position.clone(), dir.multiplyScalar(speed), life, 0x66ccff, 'beta');
  particles.push(p);
}

function spawnGamma(){
  // For gamma, create a ray from emitter toward detector with small angular spread
  const spread = 0.02 * (11 - settings.energy);
  const target = detectorMesh.position.clone().add(new THREE.Vector3((Math.random()-0.5)*spread, (Math.random()-0.5)*spread, (Math.random()-0.5)*spread));
  const dir = target.clone().sub(emitter.position).normalize();
  const ray = {origin: emitter.position.clone(), dir: dir.clone(), intensity:1.0};

  // compute attenuation through shields
  let totalMuL = 0;
  const raycaster = new THREE.Raycaster(ray.origin, ray.dir);
  for(const b of shieldBoxes){
    const ints = raycaster.intersectObject(b);
    if(ints.length >= 2){
      const d1 = ints[0].distance; const d2 = ints[1].distance; const L = Math.abs(d2-d1);
      totalMuL += b.userData.mu * L;
    } else if(ints.length === 1){
      // ray starts inside box (rare), approximate exit distance
      const d = ints[0].distance; totalMuL += b.userData.mu * d;
    }
  }
  const atten = Math.exp(-totalMuL);
  ray.intensity = atten;
  gammaRays.push({origin: ray.origin.clone(), end: emitter.position.clone().add(dir.clone().multiplyScalar(12)), intensity: atten, ttl: 0.4});
}

function makeParticle(pos, vel, life, color, kind){
  const geo = new THREE.SphereGeometry(0.03,8,8);
  const mat = new THREE.MeshBasicMaterial({color:color});
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  scene.add(mesh);
  return {mesh, vel, life, kind};
}

function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p = particles[i];
    // simple motion
    p.mesh.position.addScaledVector(p.vel, dt);
    // scattering for beta
    if(p.kind === 'beta'){
      p.vel.applyAxisAngle(new THREE.Vector3(0,1,0), (Math.random()-0.5)*0.08);
    }

    // collision with shielding: alpha stops quickly
    for(const b of shieldBoxes){
      const box = new THREE.Box3().setFromObject(b);
      if(box.containsPoint(p.mesh.position)){
        if(p.kind === 'alpha'){
          // stop and remove
          scene.remove(p.mesh); particles.splice(i,1); incrementCounts(1, p.kind); break;
        } else if(p.kind === 'beta'){
          // slow and scatter
          p.vel.multiplyScalar(0.6);
        }
      }
    }

    // detector hit
    const detBox = new THREE.Box3().setFromObject(detectorMesh);
    if(detBox.containsPoint(p.mesh.position)){
      incrementCounts(1, p.kind);
      scene.remove(p.mesh); particles.splice(i,1); continue;
    }

    p.life -= dt;
    if(p.life <= 0){ scene.remove(p.mesh); particles.splice(i,1); }
  }
}

function updateGamma(dt){
  for(let i=gammaRays.length-1;i>=0;i--){
    const g = gammaRays[i];
    g.ttl -= dt; if(g.ttl <= 0){ gammaRays.splice(i,1); continue; }
    // simulate detector response if ray passes near detector center
    const ray = new THREE.Ray(g.origin, g.end.clone().sub(g.origin).normalize());
    const detBox = new THREE.Box3().setFromObject(detectorMesh);
    const intersect = ray.intersectBox(detBox);
    if(intersect){
      // probability proportional to intensity
      if(Math.random() < g.intensity * 0.4){ incrementCounts(1, 'gamma'); }
    }
  }
}

// Counters
let counts = 0; let accumulatedDose = 0;
function incrementCounts(n, kind){
  counts += n; document.getElementById('counts').innerText = counts;
  // rough dose increment (prototype): alpha weight 20, beta/gamma weight 1
  const w = (kind === 'alpha')?20:1; const doseInc = 0.001 * n * w; accumulatedDose += doseInc; document.getElementById('dose').innerText = accumulatedDose.toFixed(3);
}

// Simple renderer for visual elements (particles & gamma lines)
let gammaLines = [];
function drawGammaLines(){
  // remove old
  for(const L of gammaLines) scene.remove(L);
  gammaLines.length = 0;
  for(const g of gammaRays){
    const geo = new THREE.BufferGeometry().setFromPoints([g.origin, g.end]);
    const mat = new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:Math.min(1,g.intensity)});
    const line = new THREE.Line(geo, mat); scene.add(line); gammaLines.push(line);
  }
}

let lastTime = performance.now()/1000;
function animate(){
  requestAnimationFrame(animate);
  const now = performance.now()/1000; const dt = Math.min(0.06, now - lastTime); lastTime = now;
  controls.update();

  spawn(dt);
  updateParticles(dt);
  updateGamma(dt);
  drawGammaLines();

  renderer.render(scene, camera);
}
