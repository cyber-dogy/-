from pathlib import Path
import hashlib,json
O=Path(__file__).resolve().parent;B=O.parent/'PTC单一媒体导演接线-v1/ptc-material-preview.director.js';raw=B.read_bytes();assert hashlib.sha256(raw).hexdigest()=='9aed91546c4c744d8956ec5a0435898243c27585f45f0e0e6bb976f45b90d48c';s=raw.decode('utf-8')
def replace(a,b):
 global s
 assert s.count(a)==1,a[:100];s=s.replace(a,b)
replace("bridgeRevision==='ptc-single-media-v1'","bridgeRevision==='ptc-single-media-hold-v1'")
replace("bridgeRevision:'ptc-single-media-v1'","bridgeRevision:'ptc-single-media-hold-v1'")
replace('let directorOperation=null,directorSerial=0;', 'let directorOperation=null,directorSerial=0,holdOperation=null,holdReceipt=null,holdBoard=null,holdImage=null,holdResourceURL=null,holdSerial=0,holdFrameSerial=0,rendererRunContext=null;')
replace("function stops(reason='stopped'){settleDirector", "function stops(reason='stopped'){cancelHold(reason);settleDirector")
replace("stops('superseded');$('scene').value=sceneId;", "stops('superseded');rendererRunContext=JSON.parse(JSON.stringify(ticket.context));$('scene').value=sceneId;")
replace("function setBoard(b){if(b===board)return;", "function setBoard(b,readyImage=null){if(holdOperation&&b!==holdOperation.board)cancelHold('board-superseded');if(holdReceipt&&b!==holdBoard)cancelHold('board-superseded');if(b===board&&!readyImage)return;")
replace("image=imageFor(b?.asset);transitionAt=performance.now();}board=b;", "image=readyImage||imageFor(b?.asset);transitionAt=performance.now();}else if(readyImage)image=readyImage;board=b;")
replace("draw(image,frame,fade);ctx.globalAlpha=1;", "const painted=draw(image,frame,fade);ctx.globalAlpha=1;holdFrameDrawn(frame,fade,painted);")
replace("function draw(im,frame,alpha){if(!im?.complete||!im.naturalWidth)return;", "function draw(im,frame,alpha){if(!im?.complete||!im.naturalWidth||!im.naturalHeight)return false;")
replace("ctx.drawImage(im,x,y,iw,ih);}", "try{ctx.drawImage(im,x,y,iw,ih);return true}catch(e){if(holdOperation&&im===holdOperation.image)holdError(holdOperation,'canvas-draw-error');return false;}}")
replace('sceneKey:sid,visual,voiceState:', "sceneKey:board?.id?.startsWith('location-hold:')?board.id:sid,visual,voiceState:")
replace("sceneId:sid,transport:","sceneId:sid,holdPresentation:holdCurrent(),locationHoldPending:holdOperation?{sceneId:holdOperation.asset.sceneId,cardId:holdOperation.asset.cardId,face:holdOperation.asset.face}:null,transport:")
replace("$('seek').oninput=()=>{if(directorOperation)","$('seek').oninput=()=>{if(holdOperation||holdReceipt)return;if(directorOperation)")
anchor='let lastStatus=0;function tick(now)';assert s.count(anchor)==1;s=s.replace(anchor,(O/'hold-port-functions.js').read_text(encoding='utf-8')+'\n'+anchor)
replace("getSnapshot:()=>({sceneId:sid,", "getSnapshot:()=>({sceneId:holdReceipt?.sceneId||sid,hold:holdCurrent(),")
replace("stop:stops,present:presentForDirector,", "stop:stops,holdPort:{present:presentHold,current:holdCurrent,invalidateRevision:invalidateHoldRevision},present:presentForDirector,")
p=O/'ptc-material-preview.hold.js';p.write_bytes(s.encode('utf-8'));r={'baseViewerSHA256':hashlib.sha256(raw).hexdigest(),'derivedViewerSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'sameExistingCanvasAndAudio':True,'mediaCopied':False,'oldFrozenFilesChanged':False,'nativeBrowserQA':False};(O/'同画布停留接口派生回执.json').write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(r))