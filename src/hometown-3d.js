/**
 * Three.js 3D Living Capital ("Hometown") Renderer using regional 0 A.D. GLB buildings.
 * Shares Three.js / GLTFLoader / MeshoptDecoder from three-battle.bundle.js (zero bundle duplication).
 */
import {THREE, GLTFLoader, MeshoptDecoder, KTX2Loader, detailedRegionalFamilyForRealm} from './three-battle.bundle.js';

const GRID = 8;
const TILE = 4.2;
const HALF = (GRID - 1) * TILE * 0.5;
const plotToWorld = idx => [((idx % GRID) * TILE) - HALF, (Math.floor(idx / GRID) * TILE) - HALF];

const FAMILY_LOOKUP = new Map([
 ['vijayanagara', 'india'], ['bahmani', 'india'], ['mysore', 'india'], ['madurai', 'india'], ['delhi', 'india'], ['bengal', 'india'], ['gujarat', 'india'], ['malwa', 'india'], ['jaunpur', 'india'], ['orissa', 'india'], ['mewar', 'india'],
 ['ottomans', 'persia'], ['mamluks', 'persia'], ['persia', 'persia'], ['safavids', 'persia'], ['timurids', 'persia'], ['qara', 'persia'], ['aq-qoyunlu', 'persia'], ['karaman', 'persia'], ['oman', 'persia'], ['yemen', 'persia'],
 ['ming', 'east_asia'], ['manchu', 'east_asia'], ['joseon', 'east_asia'], ['ashikaga', 'east_asia'], ['hosokawa', 'east_asia'], ['oda', 'east_asia'], ['ayutthaya', 'east_asia'], ['dai-viet', 'east_asia'], ['majapahit', 'east_asia'], ['malacca', 'east_asia'], ['khmer', 'east_asia'],
 ['ethiopia', 'africa'], ['mali', 'africa'], ['songhai', 'africa'], ['kilwa', 'africa'], ['kongo', 'africa'], ['benin', 'africa'], ['kanem', 'africa'], ['adal', 'africa'],
 ['byzantium', 'mediterranean'], ['byzantine', 'mediterranean'], ['venice', 'mediterranean'], ['genoa', 'mediterranean'], ['papal', 'mediterranean'], ['naples', 'mediterranean'], ['aragon', 'mediterranean'], ['castile', 'mediterranean'], ['portugal', 'mediterranean'], ['serbia', 'mediterranean']
]);

export function hometownRegionalFamily(realmId) {
 const id = String(realmId || '').toLowerCase();
 const known=FAMILY_LOOKUP.get(id);if(known)return known;
 return ({south_india:'india',north_india:'india',china:'east_asia',japan:'east_asia',southeast_asia:'east_asia',ottoman:'persia',steppe:'persia',persia:'persia',africa:'africa',byzantine:'mediterranean'})[detailedRegionalFamilyForRealm(id)]||'europe';
}

export function buildingRoleForKey(key) {
 const k=String(key||'').toLowerCase();
 const roles={town:'townHall',palace:'palace',farm:'farm',reservoir:'farm',house:'house',well:'granary',lumber:'smithy',granary:'granary',quarry:'smithy',market:'market',bakery:'market',barracks:'barracks',iron:'smithy',forge:'smithy',chapel:'church',church:'church',shrine:'church',archery:'barracks',mill:'granary',tavern:'market',warehouse:'granary',stable:'barracks',fort:'fort',watchtower:'tower',gatehouse:'gate',watermill:'granary',goldmine:'smithy',tradehall:'market',apothecary:'church',workshop:'smithy',school:'church',library:'church',university:'church',academy:'barracks',foundry:'smithy',armory:'barracks',bank:'market',hospital:'church',guild:'market',arsenal:'smithy',mint:'smithy',citadel:'fort',archives:'church',dovecote:'house'};
 return roles[k]||'house';
}

let manifestPromise = null;
function loadHometown0adManifest() {
 if (!manifestPromise) {
  manifestPromise = fetch('assets/hometown/0ad/manifest.json').then(r => r.ok ? r.json() : null).catch(() => null);
 }
 return manifestPromise;
}

export class Hometown3DScene {
 constructor(canvas, callbacks = {}) {
  this.canvas = canvas;
  this.callbacks = callbacks;
  this.disposed = false;
  this.yaw = 0.72;
  this.pitch = 0.83;
  this.distance = 54;
  this.pan = [0, 0];
  this.modelsReady = false;
  this.templates = new Map();
  this.buildingsGroup = new THREE.Group();
  this.tilesGroup = new THREE.Group();
  this.wallsGroup = new THREE.Group();
  this.citizensGroup = new THREE.Group();
  this.regionalScenery = new THREE.Group();
  this.sceneRegion = null;
  this.hitMeshes = [];
  this.lastKey = '';
  this.raycaster = new THREE.Raycaster();
  this.pointer = new THREE.Vector2();
  this.clockStart = performance.now();

  this.renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'});
  this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  this.renderer.toneMappingExposure = 1.24;

  this.scene = new THREE.Scene();
  this.scene.background = new THREE.Color(0x88a2a6);
  this.scene.fog = new THREE.FogExp2(0x9ab0aa, 0.0085);

  this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.5, 220);

  // Sky Dome
  const skyGeo = new THREE.SphereGeometry(140, 20, 12);
  const pos = skyGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const zenith = new THREE.Color(0x4a6f8f), hor = new THREE.Color(0xdccaa8), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
   const ny = Math.max(0, Math.min(1, (pos.getY(i) + 15) / 145));
   c.copy(hor).lerp(zenith, ny);
   cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  this.scene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false})));

  // Warm Golden-Hour Sunlight + Sky Fill
  this.scene.add(new THREE.HemisphereLight(0xe5eff2, 0x514632, 1.9));
  const sun = new THREE.DirectionalLight(0xffe7b8, 2.3);
  sun.position.set(-28, 42, 32);
  this.scene.add(sun);

  this._buildTerrainBase();
  this.scene.add(this.tilesGroup);
  this.scene.add(this.wallsGroup);
  this.scene.add(this.buildingsGroup);
  this.scene.add(this.citizensGroup);
  this.scene.add(this.regionalScenery);
  this._buildCitizens();

  this.loader = new GLTFLoader();
  try {
   this.ktx2Loader = new KTX2Loader().setTranscoderPath('assets/three/basis/').detectSupport(this.renderer);
   this.loader.setKTX2Loader(this.ktx2Loader);
  } catch (_e) {}
  this._decoderReady = MeshoptDecoder.ready.then(() => {
   if (!this.disposed) this.loader.setMeshoptDecoder(MeshoptDecoder);
  }).catch(() => {});

  this._bindPointer();
  this._raf = requestAnimationFrame(() => this._loop());
 }

 _buildTerrainBase() {
  // Sculpted green capital island & distant foothills
  const geo = new THREE.PlaneGeometry(110, 110, 48, 48);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const grass = new THREE.Color(0x6e854d), plaza = new THREE.Color(0xb6a682), road = new THREE.Color(0x9a8560), outer = new THREE.Color(0x4b633c), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
   const x = pos.getX(i), z = pos.getZ(i);
   const distEdge = Math.max(Math.abs(x), Math.abs(z));
   const hill = distEdge > 21 ? Math.sin(x * 0.14) * Math.cos(z * 0.14) * 1.4 + (distEdge - 21) * 0.16 : 0;
   pos.setY(i, hill);
   c.copy(distEdge > 20 ? outer : grass);
   if (Math.abs(x + 2.1) < 3.6 && Math.abs(z + 2.1) < 3.6) c.copy(plaza);
   else if ((Math.abs(x + 2.1) < 1.35 || Math.abs(z + 2.1) < 1.35) && distEdge < 20) c.copy(road);
   cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  this.terrainMesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
  this.scene.add(this.terrainMesh);
  this.fallbackTrees=new THREE.Group();this.scene.add(this.fallbackTrees);

  // Ambient perimeter trees around capital valley
  const trunkMat = new THREE.MeshLambertMaterial({color: 0x5c4129});
  const leafMat = new THREE.MeshLambertMaterial({color: 0x3f6338});
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.5, 6);
  const leafGeo = new THREE.ConeGeometry(1.15, 2.7, 7);
  for (let i = 0; i < 36; i++) {
   const ang = (i / 36) * Math.PI * 2;
   const rad = 24 + (i % 5) * 3.8;
   const tx = Math.cos(ang) * rad, tz = Math.sin(ang) * rad;
   const tr = new THREE.Mesh(trunkGeo, trunkMat);
   tr.position.set(tx, 0.75, tz);
   const lf = new THREE.Mesh(leafGeo, leafMat);
   lf.position.set(tx, 2.4, tz);
   this.fallbackTrees.add(tr,lf);
  }
 }

 _buildCitizens() {
  const cloakColors = [0xd4a45a, 0x5c8c96, 0x9e4b3d, 0xd8cdb4];
  const bodyGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.72, 6);
  const headGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const headMat = new THREE.MeshLambertMaterial({color: 0xd9b38c});
  this.citizens = [];
  for (let i = 0; i < 12; i++) {
   const grp = new THREE.Group();
   const b = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({color: cloakColors[i % cloakColors.length]}));
   b.position.y = 0.36;
   const h = new THREE.Mesh(headGeo, headMat);
   h.position.y = 0.85;
   grp.add(b); grp.add(h);
   this.citizensGroup.add(grp);
   this.citizens.push({grp, axis: i % 2, offset: (i - 6) * 0.35, speed: 1.6 + (i % 4) * 0.45, phase: i * 1.1});
  }
 }

 async _loadGlb(path) {
  if (!path) return null;
  if (this.templates.has(path)) return this.templates.get(path);
  const p = (async () => {
   await this._decoderReady;
   if (this.disposed) return null;
   const res = await this.loader.loadAsync(path);
   return res?.scene || null;
  })().catch(err => {
   console.warn('Hometown GLB load failed:', path, err);
   this.templates.delete(path);
   return null;
  });
  this.templates.set(path, p);
  return p;
 }

 async _syncRegionalScenery(family,manifest,sig){
  if(this.sceneRegion===family)return;
  const props=manifest?.regionalScenery?.[family];
  if(!props)return;
  const tree=await this._loadGlb(props.tree),rock=await this._loadGlb(props.rock);
  if(this.disposed||this.lastKey!==sig)return;
  this.regionalScenery.clear();
  const palette={persia:[0xb59a65,0x91734f],africa:[0x9d8a55,0x7b704c],india:[0x778c48,0x65763b],east_asia:[0x658453,0x4a6945],mediterranean:[0x8b945d,0x727b4d],europe:[0x6e854d,0x4b633c]}[family]||[0x6e854d,0x4b633c];
  const geo=this.terrainMesh.geometry,pos=geo.attributes.position,colors=geo.attributes.color,c=new THREE.Color(),road=new THREE.Color(0xa69270),plaza=new THREE.Color(0xb6a682);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),d=Math.max(Math.abs(x),Math.abs(z));
   c.setHex(d>20?palette[1]:palette[0]);c.multiplyScalar(.94+.08*Math.sin(x*.23)*Math.cos(z*.19));
   if(Math.abs(x+2.1)<3.6&&Math.abs(z+2.1)<3.6)c.copy(plaza);
   else if((Math.abs(x+2.1)<1.35||Math.abs(z+2.1)<1.35)&&d<20)c.copy(road);
   colors.setXYZ(i,c.r,c.g,c.b);
  }colors.needsUpdate=true;
  const place=(tpl,x,z,height,yaw)=>{if(!tpl)return;const n=tpl.clone(true);n.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(n),s=height/Math.max(.2,box.max.y-box.min.y);
   const d=Math.max(Math.abs(x),Math.abs(z)),ground=d>21?Math.sin(x*.14)*Math.cos(z*.14)*1.4+(d-21)*.16:0;
   n.scale.setScalar(s);n.position.set(x,ground-box.min.y*s,z);n.rotation.y=yaw;this.regionalScenery.add(n);};
  for(let i=0;i<24;i++){const a=i*Math.PI*2/24,r=23+(i%4)*2.5;place(tree,Math.cos(a)*r,Math.sin(a)*r,2.8+(i%3)*.55,a);}
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.4;place(rock,Math.cos(a)*29,Math.sin(a)*29,1.1+(i%3)*.3,a);}
  this.fallbackTrees.visible=!tree;this.sceneRegion=family;
 }

 async syncState(state) {
  if (this.disposed || !state) return;
  const sig = JSON.stringify({
   realm: state.realmId,
   lv: state.townLevel,
   sel: state.selected,
   mode: state.mode,
   items: state.buildings.map(b => [b.key, b.tile, b.level, b.building])
  });
  if (sig === this.lastKey) return;
  this.lastKey = sig;

  const manifest = await loadHometown0adManifest();
  if (this.disposed) return;
  const fam = hometownRegionalFamily(state.realmId);
  const famMap = manifest?.families?.[fam] || {};
  if(this.lastKey!==sig)return;
  this._syncRegionalScenery(fam,manifest,sig).catch(e=>console.warn('Regional capital scenery:',e));

  // Rebuild 64 plot tiles
  const oldTileGeos=new Set();for(const child of this.tilesGroup.children){oldTileGeos.add(child.geometry);child.material?.dispose();}for(const geo of oldTileGeos)geo?.dispose();
  this.tilesGroup.clear();
  this.hitMeshes = [];
  const usedMap = new Map(state.buildings.map(b => [b.tile, b]));
  const tileGeo = new THREE.BoxGeometry(TILE * 0.86, 0.08, TILE * 0.86);
  for (let i = 0; i < 64; i++) {
   const [wx, wz] = plotToWorld(i);
   const occ = usedMap.get(i);
   const isSel = occ && occ.key === state.selected;
   const col = isSel ? 0xe4c37e : occ ? 0x627359 : (state.mode === 'build' || state.mode === 'relocate') ? 0x4b8f82 : 0x5c6f46;
   const placing=state.mode==='build'||state.mode==='relocate';
   const mat = new THREE.MeshLambertMaterial({color:col,transparent:true,opacity:isSel ? .50 : (placing&&!occ ? .26 : 0),depthWrite:false});
   const m = new THREE.Mesh(tileGeo, mat);
   m.position.set(wx, 0.05, wz);
   m.userData = {tile: i, key: occ?.key || null};
   this.tilesGroup.add(m);
   this.hitMeshes.push(m);
  }

  // Perimeter Curtain Walls & Corner Towers at Town Hall Lv 3+
  this.wallsGroup.clear();
  if (state.townLevel >= 3) {
   const wallRole = famMap.wall;
   const towerRole = famMap.tower || famMap.fort;
   const wallTpl = await this._loadGlb(wallRole);
   const towerTpl = await this._loadGlb(towerRole);
   if (this.disposed || this.lastKey!==sig) return;
   const edgeDist = HALF + TILE * 0.72;
   const placeWall = (tpl, x, z, rotY, targetH) => {
    if (!tpl) {
     const wall=new THREE.Mesh(new THREE.BoxGeometry(9.8,targetH,0.65),new THREE.MeshLambertMaterial({color:fam==='persia'?0xb38b64:fam==='africa'?0xbd9864:0x9f9680}));
     wall.position.set(x,targetH/2,z);wall.rotation.y=rotY;this.wallsGroup.add(wall);return;
    }
    const node = tpl.clone(true);
    const box = new THREE.Box3().setFromObject(node);
    const s = targetH / Math.max(0.2, box.max.y - box.min.y);
    node.scale.setScalar(s);
    node.position.set(x, -box.min.y * s, z);
    node.rotation.y = rotY;
    this.wallsGroup.add(node);
   };
   const wallH = state.townLevel >= 7 ? 3.2 : 2.3;
   for (const sx of [-10, 0, 10]) {
    placeWall(wallTpl, sx, -edgeDist, 0, wallH);
    placeWall(wallTpl, sx, edgeDist, Math.PI, wallH);
    placeWall(wallTpl, -edgeDist, sx, Math.PI / 2, wallH);
    placeWall(wallTpl, edgeDist, sx, -Math.PI / 2, wallH);
   }
   if (state.townLevel >= 5) {
    for (const [cx, cz] of [[-edgeDist, -edgeDist], [edgeDist, -edgeDist], [-edgeDist, edgeDist], [edgeDist, edgeDist]]) {
     placeWall(towerTpl, cx, cz, 0, 4.6);
    }
   }
  }

  // Place 0 A.D. Regional 3D Buildings
  this.buildingsGroup.clear();
  const loads = await Promise.all(state.buildings.map(async b => {
   const role = buildingRoleForKey(b.key);
   const path = (b.key==='town'&&b.level>=5?famMap.palace:null)||famMap[role]||famMap.house||famMap.townHall;
   const tpl = await this._loadGlb(path);
   return {b, tpl};
  }));
  if (this.disposed || this.lastKey!==sig) return;

  for (const {b, tpl} of loads) {
   const [wx, wz] = plotToWorld(b.tile);
   const lv=Math.max(1,Number(b.level)||1);
   const targetW = b.key==='town'?Math.min(7,4.6+lv*.24):Math.min(3.85,2.85+lv*.28);
   let node;
   if (tpl) {
    node = tpl.clone(true);
    node.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(node);
    const span = Math.max(0.5, box.max.x - box.min.x, box.max.z - box.min.z);
    const s = targetW / span;
    node.scale.setScalar(s);
    node.position.set(wx, 0.08 - box.min.y * s, wz);
    node.rotation.y = (b.key === 'town' ? 0.35 : ((b.tile % 4) - 1.5) * 0.28);
   } else {
    const h = b.key === 'town' ? 2.6 : 1.6;
    node = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4), new THREE.MeshLambertMaterial({color: 0xc2ab83}));
    node.position.set(wx, h / 2 + 0.08, wz);
   }
   node.userData = {tile: b.tile, key: b.key};
   this.buildingsGroup.add(node);
   if (b.building) {
    const scaf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 3.2), new THREE.MeshLambertMaterial({color: 0xd9a74e, wireframe: true}));
    scaf.position.set(wx, 1.4, wz);
    this.buildingsGroup.add(scaf);
   }
  }
  const cottageTpl = await this._loadGlb(famMap.house || famMap.farm || famMap.granary);
  if(this.disposed||this.lastKey!==sig)return;
  if (cottageTpl) {
   const outskirts = [[-20, -16, 0.6], [19, -15, -0.8], [-19, 17, 1.4], [20, 18, -2.1], [-21, 1, 1.55], [21, -2, -1.55]];
   for (const [ox, oz, orot] of outskirts) {
    const cNode = cottageTpl.clone(true);
    cNode.updateMatrixWorld(true);
    const cBox = new THREE.Box3().setFromObject(cNode);
    const cSpan = Math.max(0.5, cBox.max.x - cBox.min.x, cBox.max.z - cBox.min.z);
    const cs = 2.7 / cSpan;
    cNode.scale.setScalar(cs);
    cNode.position.set(ox, 0.08 - cBox.min.y * cs, oz);
    cNode.rotation.y = orot;
    this.buildingsGroup.add(cNode);
   }
  }
  this.modelsReady = true;
  if (typeof globalThis !== 'undefined') globalThis.__hometown3dReady = true;
 }

 setZoomPreset(preset) {
  this.distance = preset === 'detail' ? 23 : preset === 'near' ? 36 : 54;
 }

 _bindPointer() {
  let drag = null;
  this.canvas.addEventListener('pointerdown', e => {
   if (e.button !== 0) return;
   drag = {x: e.clientX, y: e.clientY, yaw: this.yaw, moved: false};
  });
  this._onWinMove = e => {
   if (!drag || this.disposed) return;
   const dx = e.clientX - drag.x;
   if (Math.abs(dx) > 6) {
    drag.moved = true;
    this.yaw = drag.yaw - dx * 0.008;
   }
  };
  this._onWinUp = e => {
   if (!drag || this.disposed) return;
   const moved = drag.moved;
   drag = null;
   if (moved || e.target !== this.canvas) return;
   const rect = this.canvas.getBoundingClientRect();
   this.pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
   this.pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
   this.raycaster.setFromCamera(this.pointer, this.camera);
   const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
   if (hits.length) {
    const {tile, key} = hits[0].object.userData || {};
    this.callbacks.onPick?.(tile, key);
   }
  };
  window.addEventListener('pointermove', this._onWinMove);
  window.addEventListener('pointerup', this._onWinUp);
  this.canvas.addEventListener('wheel', e => {
   e.preventDefault();
   this.distance = Math.max(18, Math.min(58, this.distance + e.deltaY * 0.03));
  }, {passive: false});
 }

 _loop() {
  if (this.disposed) return;
  const host = this.canvas.parentElement || this.canvas;
  const w = Math.max(300, host.clientWidth || this.canvas.clientWidth || 720);
  const h = Math.max(240, host.clientHeight || this.canvas.clientHeight || 420);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  this.renderer.setPixelRatio(dpr);
  this.renderer.setSize(w, h, false);
  this.camera.aspect = w / h;
  this.camera.updateProjectionMatrix();

  const eyeX = this.pan[0] + Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance;
  const eyeY = Math.sin(this.pitch) * this.distance;
  const eyeZ = this.pan[1] + Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance;
  this.camera.position.set(eyeX, eyeY, eyeZ);
  this.camera.lookAt(this.pan[0], 1.2, this.pan[1]);

  const t = (performance.now() - this.clockStart) * 0.001;
  for (const c of this.citizens) {
   const walk = ((t * c.speed + c.phase) % 34) - 17;
   if (c.axis === 0) c.grp.position.set(walk, 0.08, -2.1 + c.offset * 0.45);
   else c.grp.position.set(-2.1 + c.offset * 0.45, 0.08, walk);
  }
  this.renderer.render(this.scene, this.camera);
  this._raf = requestAnimationFrame(() => this._loop());
 }

 dispose() {
  if (this.disposed) return;
  this.disposed = true;
  cancelAnimationFrame(this._raf);
  if (this._onWinMove) window.removeEventListener('pointermove', this._onWinMove);
  if (this._onWinUp) window.removeEventListener('pointerup', this._onWinUp);
  try { this.ktx2Loader?.dispose?.(); } catch (_e) {}
  this.renderer.dispose();
 }
}
