(() => {
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => [...root.querySelectorAll(q)];

  // Ảnh tham chiếu và lightbox.
  const viewCards = $$('.view-card');
  const mainImage = $('#mainImage');
  function selectView(card) {
    viewCards.forEach(item => {
      const active = item === card;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    mainImage.src = card.dataset.src;
    mainImage.onerror = () => { mainImage.onerror = null; mainImage.src = card.dataset.fallback; };
    mainImage.alt = card.dataset.title;
    $('#viewTitle').textContent = card.dataset.title;
    $('#viewCaption').textContent = card.dataset.caption;
  }
  viewCards.forEach(card => card.addEventListener('click', () => selectView(card)));
  const lightbox = $('#lightbox');
  const openLightbox = () => {
    $('#lightboxImage').src = mainImage.src;
    $('#lightboxImage').alt = mainImage.alt;
    lightbox.classList.add('open'); lightbox.setAttribute('aria-hidden', 'false');
  };
  const closeLightbox = () => { lightbox.classList.remove('open'); lightbox.setAttribute('aria-hidden', 'true'); };
  $('#zoomImage').addEventListener('click', openLightbox);
  $('#mainImageButton').addEventListener('click', openLightbox);
  $('#closeLightbox').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

  // Tabs thuyết minh.
  const tabs = $$('.tab-button');
  function selectTab(tab) {
    tabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      const panel = $('#' + item.getAttribute('aria-controls'));
      panel.hidden = !active; panel.classList.toggle('active', active);
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      const next = (index + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus(); selectTab(tabs[next]);
    });
  });

  // Mô hình sa bàn 3D. Render theo yêu cầu tương tác để tránh tải GPU liên tục.
  const canvas = $('#modelCanvas'), viewport = $('#modelViewport'), loading = $('#sceneLoading');
  window.addEventListener('error', e => {
    if (!loading.classList.contains('hidden')) loading.textContent = 'Mô hình 3D gặp lỗi khi khởi tạo. Hãy tải lại trang hoặc thử trình duyệt khác.';
  });
  if (!window.THREE) {
    loading.textContent = 'Không tải được bộ dựng 3D. Hãy kiểm tra kết nối mạng rồi tải lại trang.';
    return;
  }
  const THREE = window.THREE;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe5e0d3);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
  const target = new THREE.Vector3(0, 1.35, 0);
  const baseOffset = new THREE.Vector3(14.4, 10.1, 16.2);
  let zoom = 1;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.shadowMap.enabled = false;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  scene.add(new THREE.HemisphereLight(0xf4f4e8, 0x65503b, 1.7));
  const keyLight = new THREE.DirectionalLight(0xffe4b4, 2.0); keyLight.position.set(-8, 15, 10); scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xc9d9ea, .85); fillLight.position.set(8, 7, -9); scene.add(fillLight);
  const warmLight = new THREE.PointLight(0xffbd6d, .8, 8); warmLight.position.set(-.15, 2.1, -1.6); scene.add(warmLight);

  const root = new THREE.Group(); scene.add(root);
  const mat = (color, roughness = .86, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  function canvasTexture(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    if (kind === 'wood') {
      g.fillStyle = '#aa875c'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 34; i++) {
        const y = i * 8 + Math.random() * 5;
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(75, y - 8, 175, y + 9, 256, y - 2);
        g.strokeStyle = i % 3 ? 'rgba(64,43,27,.22)' : 'rgba(241,207,149,.34)'; g.lineWidth = 1 + Math.random() * 2; g.stroke();
      }
      for (let i = 0; i < 13; i++) { g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 12, 1.5 + Math.random() * 3, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(66,45,27,.24)'; g.fill(); }
    } else if (kind === 'soil') {
      g.fillStyle = '#815539'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1700; i++) {
        const v = 70 + Math.floor(Math.random() * 90), r = 1 + Math.random() * 4;
        g.fillStyle = `rgba(${v},${Math.floor(v * .68)},${Math.floor(v * .43)},${.08 + Math.random() * .23})`;
        g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, r, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'straw') {
      g.fillStyle = '#c2a26a'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 120; i++) {
        g.beginPath(); g.moveTo(Math.random() * 256, Math.random() * 256); g.lineTo(Math.random() * 256, Math.random() * 256);
        g.strokeStyle = i % 2 ? 'rgba(89,69,38,.32)' : 'rgba(246,224,160,.5)'; g.lineWidth = 1 + Math.random() * 2; g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5); t.encoding = THREE.sRGBEncoding; return t;
  }
  const woodTex = canvasTexture('wood'), soilTex = canvasTexture('soil'), strawTex = canvasTexture('straw');
  const M = {
    base: mat(0x4e3828), edge: mat(0x302a25), lawn: mat(0x788b4d), lawn2: mat(0x93a55c), lawn3: mat(0x516d48),
    soil: mat(0x9a7655, 1, { map: soilTex }), soilCut: mat(0xb88d67, 1, { map: soilTex }), clay: mat(0x9c563b, .98, { map: soilTex }),
    coverBrown: mat(0x59402e, 1, { map: soilTex }), coverGreen: mat(0x36553a, 1, { map: strawTex }),
    wood: mat(0x9c7144, .82, { map: woodTex }), bamboo: mat(0xc7a269, .78, { map: woodTex }), plank: mat(0xc0a06d, .86, { map: woodTex }),
    straw: mat(0xd1b574, 1, { map: strawTex }), leaf: mat(0x786747), leaf2: mat(0xa0814b), moss: mat(0x71804a), dryGrass: mat(0xc3a25f),
    dark: mat(0x342d25), bench: mat(0xd1ad72), sack: mat(0x9a8060), red: mat(0x9c4330), ochre: mat(0xd1a13e),
    stone: mat(0x827c68), stoneLight: mat(0xb2a185), water: mat(0x758b91, .3, { metalness: .08 }),
    tree1: mat(0x506541), tree2: mat(0x78814a), tree3: mat(0x9b8547), trunk: mat(0x63472f),
    olive: mat(0x676b56), cream: mat(0xe1c885), plaque: mat(0x302b26)
  };
  const add = (geo, material, pos, parent = root) => { const o = new THREE.Mesh(geo, material); o.position.set(...pos); parent.add(o); return o; };
  const box = (size, pos, material, parent = root) => add(new THREE.BoxGeometry(...size), material, pos, parent);
  const beam = (a, b, radius, material, parent = root) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(radius * .82, radius, d.length(), 7), material);
    o.position.copy(A.add(B).multiplyScalar(.5)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(o); return o;
  };
  const instanceSet = (geometry, material, transforms, parent = root) => {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length), dummy = new THREE.Object3D();
    transforms.forEach((t, i) => { dummy.position.set(...t.p); if (t.r) dummy.rotation.set(...t.r); if (t.s) dummy.scale.set(...t.s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.instanceMatrix.needsUpdate = true; parent.add(mesh); return mesh;
  };

  // Viền đế sa bàn, nền cỏ nhiều sắc độ và các mảng địa hình.
  box([14.2, .58, 10.2], [0, 0, 0], M.edge);
  box([13.85, .22, 9.85], [0, .36, 0], M.lawn);
  box([13.15, .025, 9.16], [0, .485, 0], M.lawn2);
  const turfPatches = [
    [-4.9,.5,-2.9,2.1,.04,1.2,M.lawn3], [4.9,.5,-3.3,2.4,.04,1.4,M.lawn3],
    [-4.8,.5,2.9,2.1,.04,1.1,M.lawn], [4.4,.5,3.15,2.5,.04,1.1,M.lawn3],
    [-2.6,.51,4.25,1.6,.035,.55,M.lawn2], [3.2,.51,-4.0,1.8,.035,.7,M.lawn2]
  ];
  turfPatches.forEach(([x,y,z,sx,sy,sz,m]) => { const p=box([sx,sy,sz],[x,y,z],m); p.rotation.y=(x%2)*.14; });
  // Colored soil and grass contours break up empty patches on the base.
  function terrainPatch(points, material) {
    const shape=new THREE.Shape(); points.forEach(([x,z],i)=>i===0?shape.moveTo(x,z):shape.lineTo(x,z)); shape.closePath();
    const patch=add(new THREE.ShapeGeometry(shape),material,[0,.505,0]); patch.rotation.x=-Math.PI/2; return patch;
  }
  terrainPatch([[-6,-1.4],[-5.1,-1.8],[-4.4,-1.1],[-4.8,-.35],[-5.8,-.5]],M.clay);
  terrainPatch([[4.7,-4.1],[6.1,-4.1],[6.2,-3.1],[5.1,-2.8],[4.4,-3.4]],M.dryGrass);
  terrainPatch([[-6.1,2.3],[-5.1,1.9],[-4.5,2.55],[-4.9,3.45],[-6,3.3]],M.lawn3);
  terrainPatch([[5.2,1.3],[6.25,1.55],[6.2,2.65],[5.3,3.1],[4.85,2.2]],M.soilCut);
  terrainPatch([[-2.8,4.05],[-1.4,4.15],[-1.1,4.55],[-2.65,4.58]],M.dryGrass);

  // Lối đi đất đỏ uốn quanh miệng hầm, bờ hào, gờ đất và ụ nhỏ.
  const pathCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.6,.515,4.75),new THREE.Vector3(-.25,.515,3.8),new THREE.Vector3(.25,.515,2.8),new THREE.Vector3(.1,.515,1.8),new THREE.Vector3(1.05,.515,.8)]);
  const footpath=add(new THREE.TubeGeometry(pathCurve,36,.48,8,false),mat(0x99714d),[0,.44,0]); footpath.scale.y=.15;
  const bermMat = mat(0x92704f);
  const bermA = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.6,.53,3.9),new THREE.Vector3(-3.2,.72,2.8),new THREE.Vector3(-3.35,.77,1.2),new THREE.Vector3(-3.8,.58,.2)]);
  const bermB = new THREE.CatmullRomCurve3([new THREE.Vector3(3.3,.53,3.4),new THREE.Vector3(3.5,.72,2.1),new THREE.Vector3(3.25,.78,.7),new THREE.Vector3(3.05,.54,-.2)]);
  add(new THREE.TubeGeometry(bermA, 28, .32, 7, false), bermMat, [0,0,0]); add(new THREE.TubeGeometry(bermB, 28, .34, 7, false), M.soilCut, [0,0,0]);
  [[-4,.58,-1.8,1.25,.16,.8],[4.2,.56,-2.4,1.4,.17,.85],[-4.4,.55,1.8,1.15,.14,.9],[4.7,.55,2.2,1.2,.14,.75]].forEach(([x,y,z,sx,sy,sz],i)=>{const o=add(new THREE.SphereGeometry(1,12,8),i%2?M.soil:M.soilCut,[x,y,z]);o.scale.set(sx,sy,sz);});
  // Một nhánh hào zig-zag, tách biệt màu nền để đọc rõ địa hình.
  const trenchBed = new THREE.CatmullRomCurve3([new THREE.Vector3(4.4,.53,3.8),new THREE.Vector3(4.05,.53,2.75),new THREE.Vector3(4.55,.53,1.65),new THREE.Vector3(4.25,.53,.55),new THREE.Vector3(4.6,.53,-.7)]);
  const trenchFloor=add(new THREE.TubeGeometry(trenchBed,34,.32,8,false),mat(0x5a4937),[0,.415,0]); trenchFloor.scale.y=.22;
  for (const side of [-1,1]) {
    const points=[new THREE.Vector3(4.4+side*.43,.56,3.8),new THREE.Vector3(4.05+side*.43,.58,2.75),new THREE.Vector3(4.55+side*.43,.58,1.65),new THREE.Vector3(4.25+side*.43,.57,.55),new THREE.Vector3(4.6+side*.43,.56,-.7)];
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.13,7,false),side<0?M.soilCut:M.soil,[0,0,0]);
  }

  // Đốm cỏ, lá khô và đá cuội được instancing để giữ số lần vẽ thấp.
  const grassTransforms=[], leafTransforms=[], stoneTransforms=[];
  for(let i=0;i<125;i++){
    let x=(Math.random()-.5)*12.6,z=(Math.random()-.5)*8.9;
    if(Math.abs(x)<2.5 && z>-3.9 && z<1.8) continue;
    grassTransforms.push({p:[x,.57,z],r:[0,Math.random()*Math.PI,Math.random()*.18],s:[.65+Math.random()*.65,.7+Math.random()*1.2,.65+Math.random()*.65]});
  }
  for(let i=0;i<46;i++){
    const x=(Math.random()-.5)*12,z=(Math.random()-.5)*8.5;
    leafTransforms.push({p:[x,.55,z],r:[-Math.PI/2,0,Math.random()*Math.PI],s:[.55+Math.random()*.8,.65+Math.random()*.8,1]});
  }
  for(let i=0;i<28;i++){
    const x=(Math.random()-.5)*12.2,z=(Math.random()-.5)*8.5;
    stoneTransforms.push({p:[x,.58,z],r:[Math.random(),Math.random()*Math.PI,Math.random()],s:[.09+Math.random()*.16,.06+Math.random()*.12,.08+Math.random()*.17]});
  }
  instanceSet(new THREE.ConeGeometry(.08,.5,5),M.moss,grassTransforms);
  instanceSet(new THREE.PlaneGeometry(.22,.42),M.leaf,leafTransforms);
  instanceSet(new THREE.DodecahedronGeometry(1,0),M.stone,stoneTransforms);

  // Cây bản địa thu nhỏ với tán lá đa sắc, xen cây bụi và cụm đá.
  const trees=[[-5.2,-3.8,2.3,0],[5.4,-3.7,2.55,1],[-5.35,1.9,2.0,2],[5.4,1.15,2.25,0],[-4.45,4.0,1.45,1],[4.45,4.05,1.6,2]];
  const treeMats=[M.tree1,M.tree2,M.tree3];
  trees.forEach(([x,z,h,variant])=>{
    const trunk=add(new THREE.CylinderGeometry(.11,.18,h,7),M.trunk,[x,.52+h/2,z]);
    const crown=add(new THREE.IcosahedronGeometry(.85+variant*.08,1),treeMats[variant],[x,.52+h+.55,z]); crown.scale.set(1.12,1.08,.98);
    const crown2=add(new THREE.IcosahedronGeometry(.56,1),treeMats[(variant+1)%3],[x-.42,.52+h+.15,z+.13]); crown2.scale.set(1,.92,.9);
    const crown3=add(new THREE.IcosahedronGeometry(.5,1),treeMats[(variant+2)%3],[x+.42,.52+h+.18,z-.1]); crown3.scale.set(1,.86,.92);
  });
  const bushes=[];
  for(let i=0;i<24;i++){const x=(Math.random()-.5)*11.5,z=(Math.random()-.5)*8;if(Math.abs(x)<2.7&&z>-3.5&&z<1.8)continue;bushes.push({p:[x,.65,z],r:[0,Math.random()*6,0],s:[.34+Math.random()*.4,.3+Math.random()*.38,.32+Math.random()*.42]});}
  instanceSet(new THREE.IcosahedronGeometry(.48,1),M.tree2,bushes);

  // Công sự chữ A và khoang trú ẩn mở mặt trước để nhìn thấy nội thất.
  const bunker = new THREE.Group(); root.add(bunker);
  const floorZ=-.95, frontZ=1.65, backZ=-3.55, apex=3.52, half=2.05;
  box([4.2,.12,5.15],[0,.59,-.95],M.dark,bunker);
  for(let i=0;i<13;i++) box([.12,.055,4.95],[-1.92+i*.32,.68,-.96],i%3===0?M.wood:M.plank,bunker);
  const framePositions=[-3.42,-2.28,-1.14,0,.92,1.58];
  framePositions.forEach((z,i)=>{
    beam([-half,.68,z],[0,apex,z],i%2?.105:.12,i%2?M.wood:M.bamboo,bunker);
    beam([0,apex,z],[half,.68,z],i%2?.105:.12,i%2?M.wood:M.bamboo,bunker);
    beam([-half,1.82,z],[half,1.82,z],.075,M.wood,bunker);
    beam([-.17,apex-.08,z],[.17,apex-.08,z],.06,M.wood,bunker);
  });
  beam([0,apex+.08,backZ],[0,apex+.08,frontZ],.14,M.wood,bunker);
  // Chằng chéo phía trong và các thanh nẹp tạo chi tiết khung.
  [-2.8,-1.65,-.5,.65].forEach(z=>{
    beam([-1.92,1.82,z],[-.25,3.25,z],.045,M.bamboo,bunker);
    beam([1.92,1.82,z],[.25,3.25,z],.045,M.bamboo,bunker);
  });
  const mattingGroup=new THREE.Group(); bunker.add(mattingGroup);
  const coverGroup=new THREE.Group(); bunker.add(coverGroup);
  // Phên tre bên dưới hai tấm mái lớn; màu nâu tạo mép lớp đất, xanh đậm là lá ngụy trang.
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const z=-2.12+i*1.12;
      const matPanel=box([2.55,.09,1.06],[side*1.08,2.22,z],M.straw,mattingGroup); matPanel.rotation.z=side===-1?.99:-.99;
    }
  }
  // Hai tấm che phủ liên tục ôm sườn lều, che phần lòng hầm ở góc nhìn toàn cảnh.
  for(const side of [-1,1]){
    const angle=side===-1?.99:-.99;
    const soilPanel=box([3.76,.24,5.45],[side*1.02,2.13,-.98],M.coverBrown,coverGroup); soilPanel.rotation.z=angle;
    const leafPanel=box([3.12,.1,4.45],[side*1.02,2.31,-.98],M.coverGreen,coverGroup); leafPanel.rotation.z=angle;
    // Vệt lá khô và rêu dẹt tạo mảng màu, không tạo các ụ tròn hai bên mái.
    for(let i=0;i<13;i++){
      const run=.25+(i%4)*.42, x=side*run, y=apex-(apex-.68)*(run/half)+.11, z=-3.15+Math.floor(i/4)*1.1+(i%2)*.18;
      const leafStrip=box([.16,.022,.58],[x,y,z],i%4===0?M.dryGrass:i%4===1?M.leaf2:i%4===2?M.moss:M.leaf,coverGroup);
      leafStrip.rotation.z=angle; leafStrip.rotation.y=(i%2?-.18:.18);
    }
  }
  // Vách cuối hầm, thanh lót, băng ghế ghép nan.
  const backWall=add(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(-2.02,.7);s.lineTo(0,3.48);s.lineTo(2.02,.7);s.closePath();return s;})()),M.dark,[0,0,0],bunker);
  backWall.position.z=-3.5; backWall.material.side=THREE.DoubleSide;
  for(let i=0;i<8;i++) beam([-1.75+i*.5,.82,-3.43],[-.05+i*.014,3.2,-3.43],.035,M.bamboo,bunker);
  const benchX=1.26, benchZ=-1.2;
  for(let i=0;i<4;i++) box([.16,.075,2.15],[benchX-.24+i*.16,.97,benchZ],i%2?M.bench:M.plank,bunker);
  for(const z of [-2.0,-.42]) for(const x of [benchX-.19,benchX+.19]) box([.09,.48,.1],[x,.72,z],M.wood,bunker);
  // Bao đất màu nâu cát xếp thấp sát cửa, chừa hành lang chính.
  [[-1.35,.82,.95],[-1.35,1.12,.88],[-.92,.82,.7],[-1.3,.82,.35]].forEach(([x,y,z],i)=>{
    const sack=add(new THREE.SphereGeometry(.34,14,10),i%2?M.sack:M.cream,[x,y,z],bunker); sack.scale.set(1.2,.56,.76); sack.rotation.y=i*.24;
  });
  // Gờ cửa thấp bằng gỗ và dải sáng dịu ở lối vào.
  beam([-1.98,.72,1.56],[0,3.46,1.56],.12,M.bamboo,bunker); beam([0,3.46,1.56],[1.98,.72,1.56],.12,M.bamboo,bunker);
  beam([-1.15,1.9,1.54],[1.15,1.9,1.54],.08,M.wood,bunker);

  // Biển hiện vật nhỏ trên đế, trình bày như sa bàn trưng bày trong bảo tàng.
  const labelCanvas=document.createElement('canvas'); labelCanvas.width=768; labelCanvas.height=160;
  const lc=labelCanvas.getContext('2d'); lc.fillStyle='#f3e4bd'; lc.fillRect(0,0,768,160); lc.strokeStyle='#9c6e2e'; lc.lineWidth=8; lc.strokeRect(7,7,754,146);
  lc.fillStyle='#2d4639'; lc.font='bold 40px Georgia'; lc.textAlign='center'; lc.fillText('HẦM TRÚ ẨN HÌNH CHỮ A',384,68);
  lc.fillStyle='#76562e'; lc.font='26px Segoe UI, sans-serif'; lc.fillText('KHÁNG CHIẾN CHỐNG MỸ  ·  GDQP-AN',384,116);
  const labelTex=new THREE.CanvasTexture(labelCanvas); labelTex.encoding=THREE.sRGBEncoding;
  const label=box([3.65,.1,.68],[3.95,.57,4.08],M.plaque); label.rotation.y=-.12;
  const labelFace=add(new THREE.PlaneGeometry(3.38,.54),new THREE.MeshBasicMaterial({map:labelTex}),[3.95,.64,4.08]); labelFace.rotation.y=-.12;
  // Cọc tre và dây giăng thấp quanh rìa một đoạn sa bàn.
  for(let i=0;i<6;i++){
    const x=-5.9+i*.52; beam([x,.52,-4.05],[x,.92,-4.05],.045,M.bamboo);
    if(i<5) beam([x,.78,-4.05],[x+.52,.78,-4.05],.025,M.wood);
  }
  // Cọc chỉ hướng, bao cát phụ và dụng cụ nhỏ tăng độ rõ của bối cảnh.
  const marker=box([.7,.08,.42],[-4.75,.59,-.1],M.red); marker.rotation.y=.12;
  box([.13,.5,.13],[-4.75,.85,-.1],M.wood);
  for(let i=0;i<5;i++){
    const pile=add(new THREE.SphereGeometry(.23,12,8),i%2?M.sack:M.soilCut,[-3.1+i*.37,.62,3.48]); pile.scale.set(1.2,.53,.7);
  }

  // Máy bay trinh sát mô hình tĩnh được treo trên hai trụ mảnh phía trên sa bàn.
  const supports=new THREE.Group(); root.add(supports);
  beam([-1.25,.55,-2.55],[-1.25,6.2,-2.55],.025,M.dark,supports);
  beam([1.25,.55,-2.55],[1.25,6.2,-2.55],.025,M.dark,supports);
  const aircraft=new THREE.Group(); aircraft.position.set(0,6.35,-2.55); root.add(aircraft);
  const fuselage=add(new THREE.CylinderGeometry(.12,.18,2.4,10),M.olive,[0,0,0],aircraft); fuselage.rotation.x=Math.PI/2;
  box([4.45,.1,.72],[0,.02,-.12],M.olive,aircraft);
  box([1.5,.08,.48],[0,.12,-.98],M.tree2,aircraft);
  box([.11,.42,.4],[0,.22,-.98],M.olive,aircraft);
  beam([0,-.02,1.06],[0,.02,1.58],.035,M.ochre,aircraft);
  box([.045,.8,.07],[0,0,1.56],M.ochre,aircraft);
  // Dấu tròn màu son trên cánh giúp máy bay đọc rõ từ xa.
  const insigniaMat=mat(0xb84634,.45);
  [-1,1].forEach(side=>{const mark=add(new THREE.CircleGeometry(.19,16),insigniaMat,[side*1.12,.083,-.1],aircraft);mark.rotation.x=-Math.PI/2;});

  // Tán bụi sáng đứng yên trong vệt nắng bên trong hầm (không chạy animation nền).
  const dustPos=[]; for(let i=0;i<35;i++) dustPos.push((Math.random()-.5)*2.2,.9+Math.random()*2.1,-3.05+Math.random()*3.8);
  const dustGeometry=new THREE.BufferGeometry(); dustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xffdfa0,size:.045,transparent:true,opacity:.56,depthWrite:false})); root.add(dust);

  const LOOKS={overall:{x:.12,y:-.14,cover:true,label:'Toàn cảnh sa bàn'},interior:{x:.02,y:-.42,cover:false,label:'Khung tre gỗ & lòng hầm'},terrain:{x:-.23,y:.7,cover:true,label:'Địa hình & ngụy trang'}};
  function setLook(name){
    const look=LOOKS[name]||LOOKS.overall; root.rotation.set(look.x,look.y,0); coverGroup.visible=look.cover;
    if(name==='interior') zoom=.94; else if(name==='terrain') zoom=1.04; else zoom=1;
    applyCamera(); $('#modelStatus').textContent=look.label;
    $$('.model-view-button[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset===name));
    $('#layerToggle').setAttribute('aria-pressed',String(!coverGroup.visible)); $('#layerToggle').textContent=coverGroup.visible?'Bóc lớp phủ':'Hiện lớp phủ'; renderSoon();
  }
  $$('.model-view-button[data-preset]').forEach(button=>button.addEventListener('click',()=>setLook(button.dataset.preset)));
  $('#layerToggle').addEventListener('click',()=>{
    coverGroup.visible=!coverGroup.visible; $('#layerToggle').setAttribute('aria-pressed',String(!coverGroup.visible));
    $('#layerToggle').textContent=coverGroup.visible?'Bóc lớp phủ':'Hiện lớp phủ'; $('#modelStatus').textContent=coverGroup.visible?'Lớp đất, rơm và ngụy trang':'Đã lộ khung chịu lực';
    $$('.model-view-button[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset==='interior'&&!coverGroup.visible)); renderSoon();
  });
  function applyCamera(){camera.position.copy(target).addScaledVector(baseOffset,zoom);camera.lookAt(target);}
  $('#resetModel').addEventListener('click',()=>{zoom=1;setLook('overall');$('#modelHint').classList.remove('fade');});

  let queued=false;
  function renderSoon(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;renderer.render(scene,camera);});}
  function resize(){const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();applyCamera();renderSoon();}
  if(window.ResizeObserver)new ResizeObserver(resize).observe(viewport);else window.addEventListener('resize',resize);
  resize(); loading.classList.add('hidden');

  let pointer=null; const pointers=new Map(); let pinchStart=0,pinchZoom=1;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1)pointer={x:e.clientX,y:e.clientY};
    if(pointers.size===2){const pts=[...pointers.values()];pinchStart=distance(pts[0],pts[1]);pinchZoom=zoom;pointer=null;}
    $('#modelHint').classList.add('fade');
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1&&pointer){const p=pointers.get(e.pointerId),dx=p.x-pointer.x,dy=p.y-pointer.y;root.rotation.y+=dx*.009;root.rotation.x=Math.max(-.42,Math.min(.42,root.rotation.x+dy*.0045));pointer={x:p.x,y:p.y};renderSoon();}
    else if(pointers.size===2){const pts=[...pointers.values()];if(pinchStart>0){zoom=Math.max(.68,Math.min(1.5,pinchZoom*pinchStart/distance(pts[0],pts[1])));applyCamera();renderSoon();}}
  });
  const release=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinchStart=0;if(!pointers.size)pointer=null;};
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.68,Math.min(1.5,zoom*Math.exp(e.deltaY*.001)));applyCamera();renderSoon();},{passive:false});
  canvas.addEventListener('dblclick',()=>{zoom=1;applyCamera();renderSoon();});
  setLook('overall');
})();
