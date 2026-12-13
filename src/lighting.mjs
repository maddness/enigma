import * as T from 'three'

// Orthographic screen-space ambient occlusion. Soft creases separate the
// moving keys, teeth, fingers and glasses without baking a fixed view.
export function makeLighting(renderer) {
  const size = renderer.getDrawingBufferSize(new T.Vector2())
  const target = new T.WebGLRenderTarget(size.x, size.y, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(size.x, size.y, T.UnsignedIntType),
    colorSpace: T.SRGBColorSpace,
  })
  const ao = new T.WebGLRenderTarget(size.x, size.y, { depthBuffer: false })
  const renderScene = new T.Scene()
  const screenCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  const uniforms = {
    colorMap: { value: target.texture },
    zMap: { value: target.depthTexture },
    aoMap: { value: ao.texture },
    delta: { value: new T.Vector2(1 / size.x, 1 / size.y) },
    px: { value: 1 },
    range: { value: 100 },
    strength: { value: 1.88 },
    nearZ: { value: 0 },
    focus: { value: 0 },
    isolate: { value: 0 },
  }
  const screen = `
    varying vec2 coord;
    void main() {
      coord = uv;
      gl_Position=vec4(position.xy,0.,1.);
    }
  `
  const common = `
    varying vec2 coord;
    uniform sampler2D colorMap, zMap;
    uniform vec2 delta;
    uniform float px,range,strength,nearZ,focus,isolate;
    float depthAt(vec2 xy){ float d=texture2D(zMap,xy).r;
      return (nearZ>0.) ? nearZ-(range+nearZ)*nearZ/((range+nearZ)-range*d) : -d*range; }
  `
  const shade = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: screen,
    fragmentShader:
      common +
      `
    float gradient(float z,vec2 offset){
      float a=depthAt(coord+offset)-z;
      float b=z-depthAt(coord-offset);
      return (abs(a)<abs(b)?a:b)/px;
    }
    void main() {
      float z=depthAt(coord);
      if(z < -range+.01){gl_FragColor=vec4(0.);return;}
      vec3 n=normalize(vec3(-gradient(z,vec2(delta.x,0.)),-gradient(z,vec2(0.,delta.y)),1.));
      float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float a=6.283185*seed;
      vec2 dir=vec2(cos(a),sin(a));
      float sum=0.;
      const int count=24;
      const float R=.74;
      for(int i=0;i<count;i++){
        float f=(float(i)+seed)/float(count);
        float radius=1.6+f*f*R/px;
        vec2 offset=floor(dir*radius+.5);
        float other=depthAt(coord+delta*offset);
        vec3 dv=vec3(offset*px,other-z);
        float dist=length(dv);
        float w=clamp(1.-dist/R,0.,1.);
        sum+=max(0.,dot(n,dv)/dist-.072)*w;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      gl_FragColor=vec4(vec3(clamp(sum*3.1/float(count),0.,1.)),1.);
    }`,
  })
  const finish = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: screen,
    fragmentShader:
      common +
      `
    uniform sampler2D aoMap;
    void main(){
      vec4 c=texture2D(colorMap,coord);
      float depth=depthAt(coord);
      if(depth>-range+.01){
        float occlusion=0., total=0.;
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
          vec2 uv=coord+vec2(float(i),float(j))*delta*1.3;
          float d=abs(depthAt(uv)-depth);
          float w=1.0/(1.+d*d*520.);
          total+=w;
          occlusion+=texture2D(aoMap,uv).r*w;
        }
        float factor=clamp(occlusion*strength/max(.01,total),0.,.86);
        c.rgb*=vec3(1.)-factor*vec3(.959,1.,1.);
      }
      vec2 uv=coord-.5;
      float shade=1.-mix(.945,.61,isolate)*smoothstep(.19,.62,length(uv*vec2(1.3,1.041)));
      float lamplight=isolate*smoothstep(range-3.,range-1.,-depth);
      float halo=1.-smoothstep(.0,.72,length((uv+vec2(.1,-.05))*vec2(1.,1.66)));
      // Preserve the transparent current and glow between opaque drums.
      c.rgb+=lamplight*(vec3(.0009,.0006,.0005)+halo*vec3(.018,.012,.007));
      c.rgb*=mix(1.,1.26,isolate);
      c.rgb=pow(max(vec3(.0),c.rgb*vec3(1.075,1.046,1.01)),vec3(1.087))*shade;
      c.rgb+=vec3(.001,.0012,.0023);
      gl_FragColor=c;
      #include <colorspace_fragment>
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      gl_FragColor.rgb+=.016*(grain-.5);
    }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shade)
  quad.frustumCulled = false
  renderScene.add(quad)
  function draw(scene, camera) {
    renderer.getDrawingBufferSize(size)
    if (target.width !== size.x || target.height !== size.y) {
      target.setSize(size.x, size.y)
      ao.setSize(size.x, size.y)
      uniforms.delta.value.set(1 / size.x, 1 / size.y)
    }
    uniforms.nearZ.value = camera.isPerspectiveCamera ? camera.near : 0
    uniforms.px.value = camera.isPerspectiveCamera
      ? camera.userData.size / size.y
      : (camera.top - camera.bottom) / camera.zoom / size.y
    uniforms.range.value = camera.far - camera.near
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    quad.material = shade
    renderer.setRenderTarget(ao)
    renderer.render(renderScene, screenCam)
    quad.material = finish
    renderer.setRenderTarget(null)
    renderer.render(renderScene, screenCam)
  }
  return { draw, uniforms }
}
