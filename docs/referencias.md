# Referencias

Lo que leímos para decidir cómo se le muestra a alguien qué puede hacer en el cuarto, y qué nos llevamos de cada cosa. Leído en diciembre de 2026.

## Enseñar sin tutorial

**[Get lost (and found) in the playful world of Hidden Folks](https://www.killscreen.com/get-lost-found-playful-world-hidden-folks)** (Killscreen, 2016). El caso más parecido al nuestro: un mundo dibujado a mano donde unas cosas se tocan y otras se arrastran.
- Probaron con sonidos y no alcanzó. Probaron con una mano que mostraba el gesto: funcionaba, pero le sacaba la gracia al descubrimiento y trataba a la persona como a un nene de cuatro años.
- Quedó esto: si tocás algo que se arrastra, se sacude apenas. El diseñador dice que es efectivísimo.

**[Building thousands of tiny interactions into Hidden Folks](https://gamedeveloper.com/design/building-thousands-of-tiny-interactions-into-i-hidden-folks-i-)** (Game Developer, 2017).
- Cada cosa que responde crea una expectativa: si se abre una puerta, se espera que se abran todas.
- Lo nuevo se enseña en lugares chicos, antes de lo grande. *Acá: la alfombra es ese lugar.*

**[The methodical catharsis of tidying in A Little to the Left](https://www.gamedeveloper.com/design/the-methodical-catharsis-of-tidying-in-a-little-to-the-left)** (Game Developer, 2022).
- Al hacer clic en un objeto, crece, se levanta y se inclina: así se ve que se puede mover.

**[Onboarding techniques](https://create.roblox.com/docs/production/game-design/onboarding-techniques)** (Roblox).
- Pistas con demora: aparecen solo si la persona no hizo la acción en el tiempo en que la mayoría ya la hizo, y solo la primera vez.
- La demora se ajusta mirando jugar a gente: ni tan corta que robe el descubrimiento, ni tan larga que frustre.

**[Onboarding Tutorials vs. Contextual Help](https://www.nngroup.com/articles/onboarding-tutorials/)** (Nielsen Norman, 2023).
- Los tutoriales del principio interrumpen, se saltean y se olvidan. Funciona mejor la ayuda que aparece cuando algo indica que hace falta.

**[Instructional Overlays and Coach Marks](https://www.nngroup.com/articles/mobile-instructional-overlay/)** (Nielsen Norman, 2014).
- Una pista por vez, sobre una sola acción, con poquísimo texto y en el momento en que sirve.

## Señalar qué se toca

**[A Visual Interaction Cue Framework](https://ricelab.github.io/papers/dillman2018visualinteractioncue)** (Dillman y otros, CHI 2018). Miraron 49 juegos.
- Las señales dicen qué se puede tocar, a dónde mirar o a dónde ir. Se distinguen por para qué son, cómo se ven y cuándo aparecen.

**[Control Resonant y la pintura amarilla](https://www.gamedeveloper.com/design/control-resonant-director-lays-out-case-for-avoiding-excessive-yellow-paint-)** (Game Developer). Sobre los juegos que marcan de amarillo todo lo que se usa ([el debate](https://en.wikipedia.org/wiki/Yellow_paint_debate)).
- Señalar demasiado le saca decisiones a quien juega: alguien ya decidió por vos.

## Tocar, arrastrar y deslizar

**[Drag-and-Drop: How to Design for Ease of Use](https://www.nngroup.com/articles/drag-drop/)** (Nielsen Norman, 2020).
- Lo que se arrastra tiene que parecerlo antes de agarrarlo, y verse distinto una vez agarrado.
- Con el dedo no hay cursor que avise. Para distinguir tocar, deslizar y agarrar se usa una espera cortita, y una vibración ayuda a sentir que se agarró.
- Conviene cerca de 1 cm libre alrededor de lo que se arrastra.

**[Gesture education](https://m1.material.io/growth-communications/gesture-education.html)** (Material Design 1, ya sin mantenimiento).
- El movimiento de muestra: la cosa se mueve sola un poquito, como se movería con el gesto. Solo para quien todavía no lo hizo, y casi siempre una sola vez.

**[Mobile carousels](https://www.nngroup.com/articles/mobile-carousels/)** y **[Horizontal scrolling](https://www.nngroup.com/articles/horizontal-scrolling/)** (Nielsen Norman).
- Para mostrar que hay más al costado, lo más fuerte es ver algo cortado en el borde. Las flechas muchas veces no se ven, sobre todo encima de una imagen cargada: sirven de apoyo.

## Sonido

**[Autoplay policy in Chrome](https://developer.chrome.com/blog/autoplay)** y **[Web Audio, Autoplay Policy and Games](https://developer.chrome.com/blog/web-audio-autoplay)** (Chrome).
- Sin un gesto de la persona no hay sonido. Hay excepciones (sitios donde ya se escuchó mucho, solo en la compu, o instalados), pero no sirven para una primera visita.

**[User activation](https://html.spec.whatwg.org/multipage/interaction.html#activation-triggering-input-event)** (la norma de HTML).
- Cuentan una tecla, apretar el botón del mouse o levantar el dedo. Mover el mouse no cuenta.

## Rendimiento

**[WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)** (MDN).
- Lo que más ayuda: dibujar en un lienzo más chico y juntar muchos dibujos en uno. Vale igual con three.js o sin él.

**¿Un motor propio, sin three.js?** Lo miramos por [El Grito Sagrado](https://x.com/teslanacho/status/2137219462587691233), un juego de estrategia en 2D que lo hace así. Por ahora no: en una Mac imitando un celular, con el cuarto quieto y sonando música, el procesador está libre el 95 % del tiempo y three.js usa cerca del 1 %; deslizando, el 8 %. Falta medirlo en un teléfono de verdad.
