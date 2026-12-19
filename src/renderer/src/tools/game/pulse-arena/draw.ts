import * as THREE from 'three'
import { eye, goal, height, muzzle, recoil, width, type Match, type Control } from '@shared/pulseArena'
import { Mesh } from './mesh'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import operatorUrl from './operators.glb?inline&url'
import { rigs } from './rig'
import { yard } from './yard'

const noise = `
float yardHash(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float yardNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(yardHash(i),yardHash(i+vec2(1,0)),f.x),mix(yardHash(i+vec2(0,1)),yardHash(i+1.),f.x),f.y);
}
`

function surfaceMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.8 })
  material.onBeforeCompile = shader => {
    const varyings = 'varying vec3 world, norm; varying float kind;\n'
    shader.vertexShader = varyings + 'attribute float surface;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nworld=position; norm=normal; kind=surface;'
    )
    shader.fragmentShader = varyings + noise + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(kind>.5 && kind<4.5) {
  vec3 n=normalize(norm);
  vec2 tileUv=abs(n.z)>.6?world.xy:vec2(abs(n.x)>.6?world.y:world.x,world.z);
  vec3 base=vec3(1.);
  float grain=yardNoise(tileUv*105.)-.5;
  if(abs(kind-1.)<.1){
    vec2 tile=tileUv*vec2(.72,1.37);
    tile.x+=mod(floor(tile.y),2.)*.5;
    vec2 edge=abs(fract(tile)-.5);
    base*=.94+.10*yardHash(floor(tile))-.16*smoothstep(.48,.5,max(edge.x,edge.y));
    base*=.88+.17*yardNoise(tileUv*2.)+.12*grain;
  } else if(abs(kind-4.)<.1){
    vec2 stone=tileUv*vec2(1.12,2.42)+.021*yardNoise(tileUv*13.);
    stone.x+=.5*mod(floor(stone.y),2.);
    vec2 mortar=abs(fract(stone)-.5);
    base*=.96+.09*yardHash(floor(stone))-.14*smoothstep(.478,.5,max(mortar.x,mortar.y));
    base+=.046*smoothstep(.46,.49,fract(stone.y)-.49);
    base*=.94+.1*yardNoise(tileUv*2.)+.13*grain-.19*exp(-world.z*2.);
    base*=.91+.15*yardNoise(tileUv*.45);
  } else if(kind==3.){
    base*=.84+.24*yardNoise(tileUv*vec2(2.,60.))+.07*grain;
    base*=.8+.2*smoothstep(.0,.045,fract(tileUv.y*6.));
  } else base*=1.+.055*grain;

        diffuseColor.rgb *= base*base;
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if(abs(kind-2.)<.1) roughnessFactor=.38;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(kind>4.5) totalEmissiveRadiance=diffuseColor.rgb*2.5;`)
  }
  return material
}

// 顶点按位置、法线、线性颜色、表面类型交错存储。
function geometry(source: Mesh, dynamic=false) {
  const capacity = dynamic ? Math.max(65520,source.data.length*2) : source.data.length
  const buffer = new THREE.InterleavedBuffer(new Float32Array(capacity),10)
  if (dynamic) buffer.setUsage(THREE.DynamicDrawUsage)
  const geo = new THREE.BufferGeometry()
  for (const [i,name] of ['position','normal','color','surface'].entries()) {
    geo.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,i===3 ? 1 : 3,i*3))
  }
  buffer.array.set(source.data)
  geo.setDrawRange(0,source.data.length/10)
  return geo
}

function updateMesh(mesh: THREE.Mesh, source: Mesh) {
  mesh.visible = !!source.data.length
  if (!mesh.visible) return
  const attr = mesh.geometry.getAttribute('position') as THREE.InterleavedBufferAttribute
  if (source.data.length > attr.data.array.length) {
    mesh.geometry.dispose()
    mesh.geometry = geometry(source,true)
    return
  }
  attr.data.array.set(source.data)
  attr.data.clearUpdateRanges()
  attr.data.addUpdateRange(0,source.data.length)
  attr.data.needsUpdate = true
  mesh.geometry.setDrawRange(0,source.data.length/10)
}

function camera(focal: number) {
  const cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2*Math.atan(1/focal)),1,.03,120)
  cam.up.set(0,0,1)
  cam.lookAt(1,0,0)
  return cam
}

function light(scene: THREE.Scene) {
  const fill = new THREE.HemisphereLight(0xb9dcff,0xe2c0a4,1.48)
  fill.position.set(0,0,1)
  const sun = new THREE.DirectionalLight(0xffe2b9,3.4)
  sun.target.position.set(width/2,-height/2,2)
  sun.position.copy(sun.target.position).add(new THREE.Vector3(-26,32,50))
  scene.add(fill,sun,sun.target)
  return sun
}

export async function createView(canvas: HTMLCanvasElement) {
  const {scene:source}=await new GLTFLoader().loadAsync(operatorUrl)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' })
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene(), hands = new THREE.Scene()
  const cam = camera(1.46), gunCam = camera(1.65)
  const sun = light(scene)
  light(hands)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{ left:-31,right:31,top:31,bottom:-31,near:20,far:100 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .022
  sun.shadow.bias = -.0002
  const sky = new THREE.Mesh(new THREE.SphereGeometry(82,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:noise+`varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        vec3 sky=mix(vec3(.99,.91,.76),vec3(.075,.35,.72),pow(max(0.,dir.z),.46));
        vec2 cloud=dir.xy/max(.01,dir.z)*2.;
        sky+=.18*smoothstep(.66,.88,yardNoise(cloud)*.72+yardNoise(cloud*4.)*.28);
        gl_FragColor=vec4(sky+pow(max(dot(dir,normalize(vec3(-.52,.64,1.))),0.),100.)*.75,1.);
      }`
  }))
  const material = surfaceMaterial()
  const map = new THREE.Mesh(geometry(yard()),material)
  const actors = new THREE.Mesh(geometry(new Mesh(),true),material)
  actors.frustumCulled = false
  // 游戏坐标 +Y 向右，Three.js 相机朝 +X 时右侧为 -Y。
  for (const mesh of [map,actors]) {
    mesh.scale.y = -1
    mesh.castShadow = mesh.receiveShadow = true
  }
  scene.add(sky,map,actors)
  const gunRoot = new THREE.Group()
  gunRoot.scale.y = -1
  hands.add(gunRoot)
  const cloth: THREE.MeshStandardMaterial['onBeforeCompile'] = shader => {
    const varying = 'varying vec3 fabricPos;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nfabricPos=position;'
    )
    shader.fragmentShader = varying + noise + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 weave=vec2(fabricPos.x+fabricPos.y,fabricPos.z+.4*fabricPos.x);
      float detail=1.-smoothstep(.001,.005,length(fwidth(weave)));
      float grain=yardNoise(weave*310.)-.5;
      float folds=yardNoise(weave*vec2(19.,68.))-.5;
      float thread=sin(weave.x*1750.)*sin(weave.y*1390.);
      diffuseColor.rgb*=1.+.31*folds+detail*(.42*grain+.105*thread);`
    )
  }
  // 镜片和刀刃随视角反射天空、地平线和阳光。
  const metal: THREE.MeshStandardMaterial['onBeforeCompile'] = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 reflected = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float edge = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      vec3 env = mix(vec3(.12,.084,.056),vec3(.32,.58,.87),smoothstep(-.04,.06,reflected.z));
      env += vec3(1.8)*smoothstep(.971,.997,dot(reflected,normalize(vec3(-.76,.38,.57))));
      outgoingLight += env*(.18+.46*edge);
      #include <opaque_fragment>`)
  }
  source.traverse(node=>{
    if (!(node instanceof THREE.Mesh)) return
    const mat=node.material as THREE.MeshStandardMaterial
    if (mat.name==='Jade') {
      mat.side=THREE.DoubleSide
      mat.onBeforeCompile=(shader,renderer)=>{
        metal(shader,renderer)
        shader.vertexShader='varying vec3 gem;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\ngem=position;')
        shader.fragmentShader='varying vec3 gem;\n'+noise+shader.fragmentShader.replace(
          '#include <opaque_fragment>', `
          vec2 uv=gem.yz*41.;
          float vein=yardNoise(uv*2.+yardNoise(uv*7.));
          float glint=smoothstep(.38,.82,reflected.z*.5+.5);
          outgoingLight+=diffuseColor.rgb*(.24+.65*vein+.43*glint);
          outgoingLight+=vec3(.24,.45,.3)*smoothstep(.7,.9,vein)*glint;
          #include <opaque_fragment>`)
      }
    }
    if (mat.name==='Canvas' || mat.name==='Rubber' || mat.name==='Skin') mat.onBeforeCompile=cloth
    if (mat.name==='Alloy' || mat.name==='Lens') mat.onBeforeCompile=metal
  })
  const team=new THREE.Group()
  team.scale.y=-1
  scene.add(team)
  const {models,pose}=rigs(source,team,gunRoot)
  const tip = new THREE.Vector3()

  let lastShadow = -Infinity, lastPaint = 0, sampleTime = 0, frames = 0, quality = 1
  function paint(game: Match,side: number,aim: Control,playing: boolean,t: number,flash=0,pending=false) {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    const dt = t-lastPaint
    lastPaint = t
    if (!playing || dt>250) {
      sampleTime = frames = 0
      if (!playing) quality = 1
    } else {
      sampleTime += dt
      frames++
      if (sampleTime>=1500) {
        const average = sampleTime/frames
        if (average>20) quality = Math.max(.7,quality-.1)
        else if (average<14) quality = Math.min(1,quality+.1)
        sampleTime = frames = 0
      }
    }
    const scale = Math.min(devicePixelRatio,1920/width,1080/height)*quality
    const w = Math.round(width*scale), h = Math.round(height*scale)
    if (canvas.width!==w || canvas.height!==h) renderer.setSize(w,h,false)
    const p = game.players[side]
    const local = { ...p, flash }
    if (pending && flash) {
      local.kick = Math.min(.094,p.kick+.015)
      local.burst = Math.min(15,p.burst+1)
    }
    const yaw = playing ? aim.yaw+recoil(local) : -Math.min(.415,.235*w/h)+.012*Math.sin(t*.00036)
    const tilt = playing ? aim.tilt+local.kick : -.072
    if (playing) cam.position.set(p.x,-p.y,eye(p))
    else cam.position.set(10.9,-13.2,1.29)
    cam.lookAt(cam.position.x+Math.cos(yaw),cam.position.y-Math.sin(yaw),cam.position.z+Math.tan(tilt))
    cam.zoom = playing ? 1 : Math.min(2.22,1.63*w/h)/1.46
    cam.aspect = gunCam.aspect = w/h
    gunCam.zoom = local.knife ? Math.min(1,w/h/1.38) : 1
    cam.updateProjectionMatrix()
    gunCam.updateProjectionMatrix()
    sky.position.copy(cam.position)
    const bodies = new Mesh()
    models.forEach((pose,i) => pose(game.players[i],t,!playing || i!==side))
    if (playing && p.hp) {
      if (pending) local.inspect=0
      pose(local,t,side,p.flash===5 ? tip : undefined)
    }
    for (const shooter of game.players) {
      if (!playing || !shooter.flash || game.scores.includes(goal)) continue
      const {hitX:x,hitY:y,hitZ:z} = shooter
      if (shooter.flash===5 && !shooter.knife) {
        const start = muzzle(shooter)
        if (shooter===p && p.hp) {
          // 手部与场景视角不同，按枪口的屏幕位置转回场景坐标。
          gunCam.updateMatrixWorld()
          cam.updateMatrixWorld()
          tip.project(gunCam).unproject(cam)
          start[0]=tip.x
          start[1]=-tip.y
          start[2]=tip.z
        }
        if ((x-start[0])*Math.cos(shooter.yaw)+(y-start[1])*Math.sin(shooter.yaw)>0) {
          bodies.tube(start,[x,y,z],.005,0xffd487,.002,4,5)
        }
      }
      for (let i=0;i<6;i++) bodies.tube([x,y,z],[x+.09*Math.sin(i*4),y+.09*Math.cos(i*4),z+.03*i],.013,0xffba59,.001,4,5)
    }
    updateMesh(actors,bodies)
    if (t-lastShadow>=32) {
      renderer.shadowMap.needsUpdate = true
      lastShadow = t
    }
    renderer.clear()
    renderer.render(scene,cam)
    if (playing && p.hp) {
      renderer.clearDepth()
      renderer.render(hands,gunCam)
    }
  }
  return { paint, dispose() {
    for (const mesh of [map,actors,sky]) mesh.geometry.dispose()
    const resources=new Set<THREE.Material|THREE.BufferGeometry|THREE.Skeleton|THREE.Texture>()
    for (const group of [source,team,gunRoot]) {
      group.traverse(obj=>{
        if (!(obj instanceof THREE.Mesh)) return
        resources.add(obj.geometry)
        resources.add(obj.material)
        if (obj.material.normalMap) resources.add(obj.material.normalMap)
        if (obj instanceof THREE.SkinnedMesh) resources.add(obj.skeleton)
      })
    }
    for (const resource of resources) {
      if (resource instanceof THREE.Texture && resource.image instanceof ImageBitmap) resource.image.close()
      resource.dispose()
    }
    material.dispose()
    sky.material.dispose()
    sun.shadow.dispose()
    renderer.dispose()
  } }
}
