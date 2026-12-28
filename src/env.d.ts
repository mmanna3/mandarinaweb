/** Si están las herramientas para probar desde la consola. Se define en astro.config.mjs. */
declare const __PRUEBAS__: boolean;
/** Cuándo se compiló la página. */
declare const __COMPILADO__: string;

interface Window {
  /** Si tocaron la puertita antes de que la página pudiera responder (index.astro). `false`: ya responde sola. */
  tocoPuertita?: boolean;
}
