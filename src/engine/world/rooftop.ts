import * as T from 'three'
import { Blocks, halo, rng } from '../core/blocks'
import type { World } from '../../schemas/project'

// A separate, seeded skyline. All the architecture and the thousands of lit
// windows share three draw batches. The dance floor uses a single shader.
export function rooftop(w: World, _draft: boolean) {
  const root = new T.Group(),
    r = rng(w.seed)
  const city = new Blocks(),
    lights = new Blocks(),
    deck = new Blocks(),
    strips = new Blocks()
  const fog = new T.FogExp2('#bf508c', 0.023)
  const sky = new T.Mesh(
    new T.SphereGeometry(99, 40, 30),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { day: { value: 0 } },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 d;uniform float day;
 void main(){vec3 n=normalize(d);float h=n.y;
 vec3 col=mix(vec3(1.,.28,.072),vec3(.71,.053,.278),smoothstep(-.13,.04,h));
 col=mix(col,vec3(.158,.031,.38),smoothstep(.012,.215,h));
 col=mix(col,vec3(.009,.014,.115),smoothstep(.17,.45,h));
 col=mix(col,vec3(.14,.51,.97),day*.64);
 float dist=length(n-normalize(vec3(.154,.082,-1.)));
 col+=vec3(.67,.136,.027)*exp(-dist*6.);
 if(dist<.094&&(h>.089||fract(h*79.)<.68)) col=mix(vec3(1.,.25,.06),vec3(1.,.91,.49),smoothstep(.002,.17,h));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    })
  )
  root.add(sky)
  for (let j = 0; j < 3; j++)
    for (let i = -20; i <= 20; i++) {
      const z = -11 - 9 * j - r() * 3,
        x = 2.35 * i + r() * 0.62,
        width = 1.2 + r() * 1.27
      const h =
        (0.65 + Math.min(1, Math.abs(x - 4) * 0.11) * r() * 6.8 + r() * 2.1) * (w.buildings || 0.02)
      city.add(
        x,
        h / 2 - 3,
        z,
        width,
        h + 6,
        2.3,
        ['#252444', '#202344', '#362453', '#192341'][Math.floor(r() * 4)]
      )
      if (r() < 0.41) {
        city.add(x, h + 0.31, z, width * 0.68, 0.62, 1.53, '#312945')
        lights.add(x, h + 0.7, z, width * 0.63, 0.063, 1.4, '#fe729d')
        if (r() < 0.62) {
          city.add(x, h + 1.48, z, 0.064, 1.7, 0.064, '#0d172f')
          lights.add(x, h + 2.34, z, 0.112, 0.112, 0.112, '#ff4c4d')
        }
      }
      const glow = ['#ffc183', '#ff769e', '#63baff', '#ad89ff'][Math.floor(r() * 4)]
      for (let y = h - 0.42; y > -0.5; y -= 0.45)
        for (let k = 0; k < 4; k++) {
          if (r() > 0.45)
            lights.add(x + width * (k - 1.5) * 0.218, y, z + 1.164, width * 0.14, 0.19, 0.04, glow)
        }
    }
  for (let i = 0; i < 350; i++)
    lights.add((r() - 0.5) * 88, 4 + r() * 24, -36, 0.052, 0.052, 0.05, '#ffe4ee')
  for (let i = 0; i < 36; i++)
    lights.add((r() - 0.5) * 72, r() * 6.3 + 2, -25, 1 + r() * 6, 0.04 + r() * 0.095, 0.09, '#fc829d')
  city.build(root, true)
  lights.build(root, true)
  const floorMat = new T.ShaderMaterial({
    uniforms: { beat: { value: 0 }, strength: { value: 1 } },
    vertexShader: `varying vec3 pos;void main(){vec4 wp=modelMatrix*vec4(position,1.);pos=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `varying vec3 pos;uniform float beat,strength;
 void main(){
 vec2 cell=pos.xz*1.38+.5;
 vec2 f=abs(fract(cell)-.5);
 float line=max(f.x,f.y);
 float dist=length(floor(cell));
 float v=.5+.5*cos(beat-dist*1.57);
 vec3 c=mix(vec3(.04,.88,1.),vec3(1.,.046,.48),smoothstep(-2.,2.,pos.x+.42*sin(beat)));
 float side=exp(-abs(abs(pos.x)-2.12)*1.74);
 vec3 col=vec3(.018,.019,.069)+c*(.035+.08*v+.17*side)+vec3(.035,.023,.06)*v;
 col+=c*(.087+.32*v)*smoothstep(.469,.487,line);
 col=mix(col,vec3(.002,.002,.012),smoothstep(.489,.5,line));
 col+=vec3(.19,.058,.20)*exp(-abs(pos.x)*1.93);
 gl_FragColor=vec4(col*strength,1.);
 #include <colorspace_fragment>
 }`,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(32, 22), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = 6
  root.add(floor)
  const key = new T.DirectionalLight('#ffeade', 2.15)
  key.position.set(2, 6, 5)
  root.add(key)
  const ambient = new T.HemisphereLight('#ffe4ff', '#a7b3ff', 1.54)
  root.add(ambient)
  const beams: T.Mesh[] = []
  const colors = ['#26e4ff', '#ff43a9']
  for (const s of [-1, 1]) {
    const c = colors[s === -1 ? 0 : 1],
      x = s * 2.7
    const side = new T.DirectionalLight(c, 2.7)
    side.position.set(s * 5, 2, -4)
    root.add(side)
    // Stacked dual woofers with pixel-art light rings and a cabinet grille.
    const stack = new Blocks(),
      led = new Blocks()
    stack.add(0, 1.14, 0, 1.32, 2.28, 0.98, '#17142f').add(0, 1.14, 0.49, 1.22, 2.17, 0.07, '#090b1b')
    for (const j of [-1, 1]) {
      led.add(j * 0.621, 1.14, 0.536, 0.025, 2.2, 0.05, c)
      led.add(0, 1.14 + j * 1.086, 0.531, 1.25, 0.024, 0.03, c)
    }
    for (const cy of [0.663, 1.683]) {
      const rad = cy < 1 ? 0.459 : 0.344
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12
        led.add(
          rad * Math.sin(a),
          cy + rad * Math.cos(a),
          0.55,
          0.042,
          rad * 0.289,
          0.04,
          c,
          0,
          -a + Math.PI / 2
        )
        stack.add(
          0.73 * rad * Math.sin(a),
          cy + 0.73 * rad * Math.cos(a),
          0.544,
          0.08,
          0.145,
          0.08,
          '#3d355a',
          0,
          -a + Math.PI / 2
        )
      }
      stack.add(0, cy, 0.6, 0.325, 0.325, 0.08, '#161831', 0, 0.785)
      led.add(0, cy, 0.653, 0.127, 0.127, 0.02, c, 0, 0.785)
    }
    const cabinet = new T.Group()
    cabinet.position.set(x, 0, -1.48)
    cabinet.rotation.y = -s * 0.19
    root.add(cabinet)
    stack.build(cabinet)
    led.build(cabinet, true)
    halo(cabinet, 0, 0.71, 0.67, 2.2, c, 0.48)
    halo(cabinet, 0, 1.72, 0.64, 1.76, c, 0.38)
    for (let j = 0; j < 3; j++) {
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          uniforms: { color: { value: new T.Color(c) } },
          vertexShader: `varying vec2 v;void main(){v=uv;vec3 p=position;p.x*=.06+v.y*2.;p.y+=.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
          fragmentShader: `uniform vec3 color;varying vec2 v;void main(){gl_FragColor=vec4(color,.43*(1.-v.y)*pow(max(0.,sin(3.141593*v.x)),1.3));}`,
        })
      )
      m.position.set(s * (1.88 + j * 0.96), 0.1, -3.55)
      m.scale.set(0.72, 8, 1)
      root.add(m)
      beams.push(m)
      halo(root, m.position.x, 0.28, -3.41, 1.87, c)
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (3.97 + 0.65 * j)
      deck.add(x, 1.33, -2.25, 0.36, 2.66, 0.41, '#150e31')
      strips.add(x, 1.37, -2.03, 0.107, 2.46, 0.04, c)
      halo(root, x, 1.61, -1.95, 1.21, c, 0.41)
    }
  }
  deck.add(0, 0.22, -4.56, 25, 0.44, 0.26, '#171433')
  strips.add(0, 0.453, -4.51, 25, 0.042, 0.28, '#c782ff')
  deck.build(root)
  strips.build(root, true)
  const bar = new Blocks()
  for (let i = -18; i <= 18; i++)
    bar.add(0, 0.5, 0, 0.122, 1, 0.121, i % 3 === 0 ? '#ffab77' : i < 0 ? '#78edff' : '#ff66d0')
  const eq = bar.build(root, true)
  eq.frustumCulled = false
  const matrix = new T.Matrix4()
  function update(t: number, time: string, weather: string, strength: number) {
    const beat = t * Math.PI * 4
    sky.material.uniforms.day.value = time === 'day' ? 1 : time === 'dawn' ? 0.5 : 0
    floorMat.uniforms.beat.value = beat
    floorMat.uniforms.strength.value = 0.84 * strength
    fog.density = weather === 'fog' ? 0.088 : weather === 'light_fog' ? 0.055 : 0.017
    key.intensity = 2.22 * strength
    ambient.intensity = 1.6 * strength
    beams.forEach(
      (m, i) =>
        (m.rotation.z = (i < 3 ? -1 : 1) * (0.18 + (i % 3) * 0.37 + 0.17 * Math.sin(0.93 * t + i)))
    )
    for (let i = 0; i < 37; i++) {
      const h =
        0.09 + (0.5 + 0.5 * Math.cos(i * 0.71 + beat)) * (0.21 + 0.5 * (0.5 + 0.5 * Math.sin(i * 17.3)))
      eq.setMatrixAt(i, matrix.makeScale(1, h, 1).setPosition((i - 18) * 0.235, 0.49, -4.36))
    }
    eq.instanceMatrix.needsUpdate = true
  }
  return {
    root,
    fog,
    update,
    obstacles: [
      { x: -2.7, z: -1.48, r: 0.77 },
      { x: 2.7, z: -1.48, r: 0.77 },
    ],
    key,
  }
}
