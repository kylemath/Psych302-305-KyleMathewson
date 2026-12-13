/* Original vector artwork. The same fixed scene is used in all conditions. */
window.museumScene = function () {
    return `<svg class="gallery-svg" viewBox="0 0 1100 650" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="gallery-title gallery-desc">
<title id="gallery-title">The Moonlit Gallery</title>
<desc id="gallery-desc">A museum with two framed pictures. The large picture shows a crescent moon above mountains. The small picture shows abstract shapes. A blue vase stands on the left pedestal and an owl statue stands on the center pedestal. A brass key lies on a bench. The clock reads 8:20. Red ropes surround the display. A leafy plant stands on the right side.</desc>
<defs>
 <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#294a45"/><stop offset="1" stop-color="#122c2a"/></linearGradient>
 <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#3a3830"/><stop offset="1" stop-color="#171d1b"/></linearGradient>
 <linearGradient id="stone" x2="1" y2="1"><stop stop-color="#d3c6a4"/><stop offset="1" stop-color="#7b7966"/></linearGradient>
 <linearGradient id="vase" x2="1" y2="0"><stop stop-color="#164873"/><stop offset=".45" stop-color="#65b6d7"/><stop offset="1" stop-color="#246486"/></linearGradient>
 <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#e5cb8f"/><stop offset=".45" stop-color="#8b6436"/><stop offset=".7" stop-color="#d0aa60"/><stop offset="1" stop-color="#6f512e"/></linearGradient>
 <radialGradient id="light"><stop stop-color="#ffedb0" stop-opacity=".18"/><stop offset="1" stop-color="#ffedb0" stop-opacity="0"/></radialGradient>
 <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".65" fill="#fff" opacity=".04"/></pattern>
</defs>
<path fill="url(#wall)" d="M0 0H1100V480H0z"/><path fill="#0d2422" d="M0 0L100 62V450L0 520zM1100 0L1010 62V450L1100 520z"/>
<path fill="url(#floor)" d="M0 470H1100V650H0z"/>
<g stroke="#556055" opacity=".3"><path d="M550 470L200 650M550 470L900 650M280 470L0 620M820 470L1100 620M0 532H1100M0 595H1100"/></g>
<path d="M100 65H1010M100 78H1010M100 420H1010M100 438H1010" fill="none" stroke="#bba779" stroke-opacity=".25" stroke-width="3"/>
<g fill="none" stroke="#728575" stroke-opacity=".22" stroke-width="2"><path d="M127 97H308V396H127zM329 97H748V396H329zM770 97H983V396H770z"/></g>
<ellipse cx="535" cy="225" rx="330" ry="265" fill="url(#light)"/>
<!-- Large framed moon painting -->
<path fill="url(#gold)" d="M366 117H700V347H366z"/><path fill="#30291e" d="M378 129H688V335H378z"/><path fill="#131f2b" d="M387 138H679V326H387z"/>
<circle cx="587" cy="187" r="28" fill="#f2dc9e"/><circle cx="600" cy="177" r="26" fill="#131f2b"/>
<g fill="#dfc898"><circle cx="420" cy="169" r="2"/><circle cx="500" cy="184" r="1.5"/><circle cx="647" cy="160" r="1.7"/><circle cx="535" cy="153" r="1.5"/></g>
<path fill="#496260" d="M387 279L459 205L527 278L572 235L679 296V326H387z"/><path fill="#263d40" d="M387 310L487 262L557 307L626 273L679 304V326H387z"/>
<path d="M387 313Q480 291 550 314T679 309V326H387z" fill="#577375"/>
<path fill="#b5a483" d="M506 362H561V373H506z"/>
<!-- Small framed abstract painting -->
<path fill="url(#gold)" d="M162 168H280V302H162z"/><path fill="#c1ad87" d="M172 178H270V292H172z"/>
<path fill="#75483b" d="M183 279V221Q183 186 218 186Q250 186 250 221V279z"/><circle cx="220" cy="226" r="22" fill="#d1b56d"/><path d="M172 266L220 238L270 274V292H172z" fill="#334f47"/>
<!-- Clock: minute hand at 4, hour hand between 8 and 9 -->
<circle cx="863" cy="181" r="44" fill="url(#gold)"/><circle cx="863" cy="181" r="36" fill="#e4d9bb"/>
<g fill="#303c34" font-family="Georgia,serif" font-size="12" text-anchor="middle"><text x="863" y="158">12</text><text x="890" y="185">3</text><text x="863" y="212">6</text><text x="836" y="185">9</text></g>
<path d="M863 181L887 195M863 181L845 187" stroke="#29362f" stroke-width="3.5" stroke-linecap="round"/><circle cx="863" cy="181" r="3.5" fill="#29362f"/>
<!-- Pedestals and objects -->
<ellipse cx="294" cy="521" rx="99" ry="19" fill="#060f10" opacity=".4"/><ellipse cx="563" cy="539" rx="105" ry="20" fill="#060f10" opacity=".4"/>
<path d="M240 396H337V514H240z" fill="url(#stone)"/><path d="M337 396L356 384V499L337 514z" fill="#6c7161"/><path d="M230 387L249 376H356V395H230z" fill="#d5c8a8"/>
<path d="M277 287H304L301 315Q337 347 316 374Q291 388 266 374Q246 348 281 315z" fill="url(#vase)"/><ellipse cx="290.5" cy="287" rx="14" ry="5" fill="#8dc6d9"/><ellipse cx="290.5" cy="287" rx="10" ry="3" fill="#143d52"/><path d="M279 325Q267 345 275 360" fill="none" stroke="#a6d9e6" stroke-width="3" opacity=".6"/>
<path d="M506 418H606V530H506z" fill="url(#stone)"/><path d="M606 418L627 405V513L606 530z" fill="#6c7161"/><path d="M496 408L516 396H627V418H496z" fill="#d5c8a8"/>
<g fill="url(#gold)"><path d="M531 331L527 297L546 310Q561 305 575 310L592 297L588 334Q602 354 586 389H532Q517 355 531 331z"/><path d="M532 385H586V398H532z"/></g>
<path d="M532 338Q559 327 586 338L578 374L559 387L539 374z" fill="#917748"/>
<circle cx="545" cy="331" r="12" fill="#d9c793"/><circle cx="575" cy="331" r="12" fill="#d9c793"/><circle cx="545" cy="331" r="5" fill="#263530"/><circle cx="575" cy="331" r="5" fill="#263530"/><path d="M554 343H565L559 354z" fill="#e5bc6b"/>
<path d="M546 360L552 365M566 360L572 365M555 372L561 377" stroke="#d4b66d" fill="none" stroke-width="2"/>
<!-- Bench and brass key -->
<path d="M719 481H887V495H719zM729 495H740V533H729zM866 495H877V533H866z" fill="#251e16"/><path d="M712 468L736 450H904L887 481H712z" fill="#805b3f"/>
<path d="M730 464H889" stroke="#af8054" stroke-width="2"/><g stroke="#ecd17f" fill="none" stroke-width="4"><ellipse cx="787" cy="459" rx="8" ry="4"/><path d="M795 459H823M814 459V465M821 459V464"/></g>
<!-- Right-hand plant -->
<path d="M943 455L952 507H989L999 455z" fill="#a07b57"/><ellipse cx="971" cy="455" rx="28" ry="8" fill="#483d2d"/>
<g fill="none" stroke="#709271" stroke-width="4"><path d="M971 455V351M971 419L940 385M971 403L1001 370M971 438L1001 409"/></g>
<g fill="#588069"><ellipse cx="960" cy="355" rx="12" ry="26" transform="rotate(-30 960 355)"/><ellipse cx="988" cy="369" rx="12" ry="27" transform="rotate(38 988 369)"/><ellipse cx="935" cy="387" rx="13" ry="27" transform="rotate(-47 935 387)"/><ellipse cx="995" cy="408" rx="12" ry="25" transform="rotate(48 995 408)"/><ellipse cx="953" cy="424" rx="11" ry="23" transform="rotate(-43 953 424)"/></g>
<!-- Red velvet barriers -->
<path d="M177 456Q238 511 402 468Q454 516 673 481" fill="none" stroke="#742f37" stroke-width="10"/>
<path d="M177 454Q238 509 402 466Q454 514 673 479" fill="none" stroke="#ad5050" stroke-width="3"/>
<g fill="url(#gold)"><path d="M173 455H181V563H173zM398 467H406V581H398zM669 479H677V592H669z"/><ellipse cx="177" cy="563" rx="22" ry="6"/><ellipse cx="402" cy="581" rx="22" ry="6"/><ellipse cx="673" cy="592" rx="22" ry="6"/><circle cx="177" cy="452" r="9"/><circle cx="402" cy="464" r="9"/><circle cx="673" cy="476" r="9"/></g>
<path fill="url(#grain)" d="M0 0H1100V650H0z"/>
</svg>`;
};