/** Revelado de la imagen. Lo usan el render del fondo y lo que se mueve, para que no se note la diferencia. */
export const REVELADO = `
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  // g: lugar en la imagen entera, de 0 a 1, con y hacia arriba.
  vec3 revelado(vec3 x, vec2 g){
    vec3 c = pow(aces(x), vec3(1./2.2));
    float l = dot(c, vec3(.3,.59,.11));
    c = mix(vec3(l), c, .84);
    c = mix(c, c * vec3(1.04, .985, .84), .75);
    c.g += (c.r - c.g) * .07;                       // rojos hacia el óxido
    c = c * .955 + vec3(.05, .034, .016);           // negros marrones, nunca puros
    return c * (1. - .3 * smoothstep(.42, .95, length((g - vec2(.52,.5)) * vec2(1.05, 1.))));
  }`;
