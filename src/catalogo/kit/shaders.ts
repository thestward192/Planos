import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three';

/** Pantalla LED animada con los dos colores del tema. `proporcion` es ancho / alto. */
export function crearPantalla(c1: string, c2: string, proporcion: number, lado = 0) {
  const uniforms = {
    t: { value: 0 },
    on: { value: 1 },
    a: { value: new Color(c1) },
    b: { value: new Color(c2) },
    asp: { value: proporcion },
    lado: { value: lado },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader:
      'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,on,asp,lado;uniform vec3 a,b;
    void main(){
      vec2 p=(u-.5)*vec2(asp,1.); p.x+=lado;
      float r=length(p-vec2(0.,-.06)), an=atan(p.y+.06,p.x);
      float w=r+.022*sin(an*5.+t*.5)+.014*sin(an*9.-t*.7);
      float rings=smoothstep(.2,.27,abs(fract(w*5.-t*.16)-.5)+.09*sin(t*.4+r*4.));
      float sol=smoothstep(.232,.224,r);
      vec3 col=mix(b*.05,b*.8,rings*smoothstep(1.7,.25,r));
      col=mix(col,a*.95,rings*smoothstep(.72,.3,r));
      col=mix(col,mix(a*1.5,vec3(1.5,1.1,.72),smoothstep(-.2,.25,p.y)),sol);
      vec2 g=abs(fract(vec2(u.x*asp,u.y)*7.)-.5); col*=1.-.35*smoothstep(.485,.5,max(g.x,g.y));
      gl_FragColor=vec4(col*on+vec3(.006),1.);
    }`,
  });
  return {
    material,
    animar(segundos: number, encendido: number) {
      uniforms.t.value = segundos;
      uniforms.on.value = 0.25 + 0.75 * encendido;
    },
  };
}

/** Haz de luz: cono aditivo que se desvanece. No es una luz real. */
export function crearHaz(color: string) {
  const uniforms = { c: { value: new Color(color) }, k: { value: 1 } };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms,
    vertexShader: `varying float l;varying vec3 n,v;void main(){l=-position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float l;varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.8);gl_FragColor=vec4(c,1.)*f*pow(1.-clamp(l/15.,0.,1.),1.6)*.34*k;}`,
  });
  return { material, encender: (k: number) => { uniforms.k.value = k; } };
}
