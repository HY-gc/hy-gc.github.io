precision highp float;
uniform float seconds;
uniform float size;

float spot(vec2 delta, float spread) {
  return exp(-dot(delta, delta) * spread);
}

void main(){
  vec2 p = (gl_FragCoord.xy / size - .5) * vec2(7.3, -7.3);
  vec2 uv = vec2(p.x+p.y, p.y-p.x)*.70710678;
  vec2 box = abs(uv)-.59;
  float edge = length(max(box,0.)) + min(max(box.x,box.y),0.) - .11;
  float outer = smoothstep(-4./size,4./size,edge);
  // Travel along four edges, rounding the turn at each vertex.
  float phase = mod(seconds/3.+.56,4.);
  float side = floor(phase);
  float t = fract(phase);
  vec2 source = vec2(t,t-1.);
  source *= 1.-.055*pow(abs(2.*t-1.),8.);
  if(side==1.) source=vec2(-source.y,source.x);
  if(side==2.) source=-source;
  if(side==3.) source=vec2(source.y,-source.x);
  float d=max(edge,0.);
  float rim=.16+.91*spot(p-source,2.6)+.38*spot(p-source,12.)+.35*spot(p+source,4.);
  float haze=.24*spot(p-source*1.24,1.06)+.065*spot(p+source,1.55);
  float light=haze+rim*(.36*exp(-d*4.)+.45*exp(-d*16.)+.43*exp(-d*79.));
  float value = light*outer;
  value*=1.-smoothstep(2.7,3.64,max(abs(p.x),abs(p.y)));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  gl_FragColor=vec4(vec3(value+(grain-.5)*.042*smoothstep(0.,.12,value)),1.);
}
