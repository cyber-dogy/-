/* Reuse the existing settings dialog from the in-picture transport. No playback or rules changes. */
(()=>{'use strict';
 const frame=document.querySelector('.screen'),transport=frame?.querySelector('.immersive-transport'),source=document.getElementById('settingsButton'),dialog=document.getElementById('settingsDialog');
 if(!transport||!source||!dialog||document.getElementById('immersiveSettingsButton'))return;
 const home=dialog.parentElement,next=dialog.nextSibling;
 const button=document.createElement('button');button.type='button';button.id='immersiveSettingsButton';button.setAttribute('aria-label','画面内设置');button.title='设置';button.textContent='⚙';
 button.onclick=()=>{const full=document.fullscreenElement||document.webkitFullscreenElement;if(full&&!full.contains(dialog))full.append(dialog);source.click();};
 dialog.addEventListener('close',()=>{if(home&&dialog.parentElement!==home){if(next?.parentNode===home)home.insertBefore(dialog,next);else home.append(dialog);}});
 source.addEventListener('click',()=>{const item=dialog.querySelector('button[data-settings="dwlProgression"]');if(item)item.textContent='敦威治·战役设置与结算 →';});
 transport.append(button);
})();
