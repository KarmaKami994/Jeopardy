import * as THREE from 'three';

// Equirectangular decorative enamel for the hanging baubles.
function enamel(red) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0,0,0,512);
  const palette = red ? ['#650418','#f52a3c','#c30721','#69011a','#ff6a41'] :
    ['#8c490c','#fff2b3','#efab3b','#ae5b16','#ffdf78'];
  palette.forEach((color,i) => base.addColorStop(i/4,color));
  ctx.fillStyle = base;
  ctx.fillRect(0,0,1024,512);
  ctx.fillStyle = ctx.strokeStyle = '#fff1b7';
  for (const y of [147,158,350,361]) ctx.fillRect(0,y,1024,red ? 3 : 6);
  for (let x = 0; x < 1024; x += 256) {
    ctx.save();
    ctx.translate(x,256);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i=0;i<6;i++) {
      ctx.rotate(Math.PI/3);
      ctx.beginPath();
      ctx.moveTo(0,0); ctx.lineTo(0,71);
      ctx.moveTo(-20,58); ctx.lineTo(0,40); ctx.lineTo(20,58);
      ctx.stroke();
    }
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.translate(105*sign,0);
      ctx.rotate(Math.PI/4);
      ctx.fillRect(-9,-9,18,18);
      ctx.restore();
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function startWinter(canvas) {
  const context = canvas.getContext('webgl2',{alpha:true, antialias:true, powerPreference:'low-power'});
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true, antialias:true});
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 10, 2100);
  camera.position.z = 1000;
  scene.add(new THREE.HemisphereLight(0xfff8eb,0xbecfff,1.65));
  function light(x,y,z,intensity,color) {
    const lamp = new THREE.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  light(-4,7,5,2.35,0xfff1db);
  light(3,2,-2,3,0xffda96);
  light(4,1,4,.6,0xfff6f3);
  const gold = new THREE.MeshPhongMaterial({color:0xffbf49,specular:0xfff5c5,shininess:20});
  const thread = new THREE.MeshBasicMaterial({color:0xe6c17c});
  const sphere = new THREE.SphereGeometry(1,48,32);
  const lid = new THREE.CylinderGeometry(.22,.27,.24,16);
  const loop = new THREE.TorusGeometry(.125,.029,8,24);
  const cord = new THREE.CylinderGeometry(.55,.55,1,6);
  const ornament = [true,false].map(red => new THREE.MeshPhongMaterial({
    map:enamel(red),specular:0xfff5dc,shininess:65
  }));
  const hangers = [-1,1].flatMap(side => [0,1].map(small => {
    const pivot = new THREE.Group(), ball = new THREE.Group();
    const globe = new THREE.Mesh(sphere, ornament[small]);
    const cap = new THREE.Mesh(lid,gold), hook = new THREE.Mesh(loop,gold);
    cap.position.y = 1.02;
    hook.position.y = 1.23;
    ball.add(globe,cap,hook);
    const line = new THREE.Mesh(cord,thread);
    pivot.add(line,ball);
    scene.add(pivot);
    return {pivot,ball,line,side,small};
  }));

  // The camera looks through a volume of flakes at different depths.
  const count = 700;
  const coords = new Float32Array(count * 3);
  for (let i=0;i<count;i++) {
    coords[i*3] = Math.random();
    coords[i*3+1] = Math.random();
    coords[i*3+2] = Math.random()*1250-660;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(coords,3));
  const uniforms = { time:{value:0}, screenSize:{value:new THREE.Vector2()}, ratio:{value:1} };
  const flakes = new THREE.Points(geometry,new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      uniform float time, ratio;
      uniform vec2 screenSize;
      varying float opacity;
      void main(){
        float d = 1000.0-position.z;
        float seed = position.x*231.0;
        vec2 bounds = (screenSize+50.0)*d/1000.0;
        float y = fract(position.y-time*(14.0+10.0*position.x)/bounds.y);
        float x = fract(position.x+time*3.0/bounds.x);
        vec2 xy = (vec2(x,y)-0.5)*bounds;
        xy.x += sin(time*0.65+seed)*10.0;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(xy,position.z,1.0);
        gl_PointSize = ratio*(1.8+2.0*position.y)*1000.0/d;
        opacity = 0.45+0.23*sin(seed+time*0.9);
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        float r = length(gl_PointCoord-0.5);
        gl_FragColor = vec4(0.94,0.98,1.0,opacity*(1.0-smoothstep(0.1,0.5,r)));
      }`
  }));
  flakes.frustumCulled = false;
  scene.add(flakes);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const setup = document.getElementById('setup');
  const logo = setup.querySelector('.logo');
  function resize() {
    const w=innerWidth, h=innerHeight, ratio=Math.min(devicePixelRatio,1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.fov = 2*Math.atan(h/2000)*180/Math.PI;
    camera.updateProjectionMatrix();
    uniforms.screenSize.value.set(w,h);
    uniforms.ratio.value = ratio;
    geometry.setDrawRange(0,Math.min(count,Math.floor(w*h/2100)));
    const rect = logo.getBoundingClientRect();
    const scale = Math.min(1.25,rect.height/195);
    for (const {pivot,ball,line,side,small} of hangers) {
      const radius = (small ? 15 : 25)*scale;
      const x = rect.width/2 + (small ? 111 : 46)*scale;
      const length = rect.top + rect.height*(small ? .34 : .62);
      pivot.visible = !setup.hidden && x+radius < w/2-20 && w>760 && h>530;
      pivot.position.set(x*side,h/2,0);
      line.scale.y = length-radius*1.25;
      line.position.y = -line.scale.y/2;
      ball.scale.setScalar(radius);
      ball.position.y = -length;
    }
    draw();
  }
  function draw() {
    const t = uniforms.time.value;
    for (const {pivot,ball,side,small} of hangers) {
      pivot.rotation.z = .035*Math.sin(t*1.1+small+side*2);
      ball.rotation.y = .18*Math.sin(t*.57+side);
    }
    renderer.render(scene,camera);
  }
  let last=0, frame;
  function animate(now) {
    if (now-last >= 32) {
      uniforms.time.value += Math.min(.1,(now-last)/1000);
      last=now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    draw();
    if (!reduced.matches && !document.hidden) frame=requestAnimationFrame(animate);
  }
  new ResizeObserver(resize).observe(logo);
  window.addEventListener('resize',resize);
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  resize();
  refresh();
}
