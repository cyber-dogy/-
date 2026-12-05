'use strict';
// Compatibility view only. The original SceneMap owner now owns temporary presentation folding.
(()=>{window.cinematicMapFocusDebug?.destroy?.();const api={get state(){return window.sceneMapDebug?.state?.presentationFold||null},tick(){return window.sceneMapDebug?.refresh?.()},destroy(){if(window.cinematicMapFocusDebug===api)delete window.cinematicMapFocusDebug}};window.cinematicMapFocusDebug=Object.freeze(api);})();
