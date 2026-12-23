import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';

/** Degradado, estrellas y montañas en un solo shader. `noche` va de 0 a 1. */
export function crearCielo() {
  const noche = { value: 1 };
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { n: noche },
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float n;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z);
vec3 no=mix(vec3(.62,.2,.1),vec3(.12,.15,.2),smoothstep(-.01,.15,y));no=mix(no,vec3(.006,.03,.045),smoothstep(.08,.6,y));
vec3 di=mix(vec3(.72,.82,.88),vec3(.12,.34,.68),smoothstep(0.,.65,y));vec3 c=mix(di,no,n);
vec3 g=floor(v*150.);float s=step(.996,h(g))*smoothstep(.32,.08,length(fract(v*150.)-.5))*smoothstep(.12,.5,y)*n;c+=s*vec3(.75,.85,.9)*h(g+3.);
float m2=.075+.05*exp(-pow((a-.75)*2.6,2.))+.012*sin(a*7.)+.006*sin(a*19.+1.);
float m1=.035+.075*exp(-pow((a+.95)*2.2,2.))+.012*sin(a*5.+2.)+.005*sin(a*23.);
c=mix(c,mix(vec3(.36,.5,.55),vec3(.07,.075,.085),n),smoothstep(m2+.002,m2-.002,y));
c=mix(c,mix(vec3(.16,.3,.27),vec3(.018,.034,.036),n),smoothstep(m1+.002,m1-.002,y));
gl_FragColor=vec4(c,1.);}`,
  });
  const malla = new Mesh(new SphereGeometry(420, 48, 32), material);
  return {
    malla,
    ponerNoche: (n: number) => { noche.value = n; },
    liberar() {
      malla.geometry.dispose();
      material.dispose();
    },
  };
}
