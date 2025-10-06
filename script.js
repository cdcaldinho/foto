const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const stickerLayer = document.getElementById('stickerLayer');
const ligarBtn = document.getElementById('ligar');
const desligarBtn = document.getElementById('desligar');
const tirarBtn = document.getElementById('tirar');
const gravarBtn = document.getElementById('gravar');
const pararBtn = document.getElementById('parar');
const espelhoBtn = document.getElementById('espelho');
const pbBtn = document.getElementById('pb');
const downloadLink = document.getElementById('downloadLink');
const modoSelect = document.getElementById('modo');
const stickerBtns = document.querySelectorAll('.stickerBtn');

let stream = null;
let originalImage = null;
let recording = false;
let mediaRecorder = null;
let recordedChunks = [];

// Ligar câmera
ligarBtn.addEventListener('click', async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
    video.srcObject = stream;
    video.style.display = 'block';
  } catch(e) { alert('Erro: ' + e); }
});

// Desligar câmera
desligarBtn.addEventListener('click', () => {
  if(stream){
    stream.getTracks().forEach(t=>t.stop());
    video.srcObject = null;
    stream=null;
    video.style.display='none';
  }
});

// Tirar foto
tirarBtn.addEventListener('click', () => {
  if(!stream) return alert('Ligue a câmera primeiro!');
  const ctx = canvas.getContext('2d');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  originalImage = ctx.getImageData(0,0,canvas.width,canvas.height);

  // Desenhar stickers
  drawStickers();
  // Habilitar download
  downloadLink.href = canvas.toDataURL('image/png');
  downloadLink.download = 'foto.png';
  downloadLink.style.display='inline-block';
});

// Iniciar gravação
gravarBtn.addEventListener('click', () => {
  if(!stream) return alert('Ligue a câmera primeiro!');
  if(modoSelect.value !== 'video') return alert('Mude para modo vídeo!');
  
  const canvasStream = canvas.captureStream(30);
  const audioTrack = stream.getAudioTracks()[0];
  if(audioTrack) canvasStream.addTrack(audioTrack);
  recordedChunks = [];
  mediaRecorder = new MediaRecorder(canvasStream);
  mediaRecorder.ondataavailable = e => { if(e.data.size>0) recordedChunks.push(e.data); };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, {type:'video/webm'});
    const url = URL.createObjectURL(blob);
    downloadLink.href = url;
    downloadLink.download='video.webm';
    downloadLink.style.display='inline-block';
  };
  mediaRecorder.start();
  recording = true;
  pararBtn.disabled = false;
  gravarBtn.disabled = true;
  drawLoop();
});

// Parar gravação
pararBtn.addEventListener('click', () => {
  if(mediaRecorder && recording){
    mediaRecorder.stop();
    recording=false;
    pararBtn.disabled=true;
    gravarBtn.disabled=false;
  }
});

// Efeito espelho
espelhoBtn.addEventListener('click', () => {
  if(!originalImage) return alert('Tire uma foto primeiro!');
  const ctx = canvas.getContext('2d');
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  tempCanvas.width=canvas.width; tempCanvas.height=canvas.height;
  tempCtx.putImageData(originalImage,0,0);
  ctx.save();
  ctx.scale(-1,1);
  ctx.drawImage(tempCanvas,-canvas.width,0);
  ctx.restore();
});

// Efeito P&B
pbBtn.addEventListener('click', () => {
  if(!originalImage) return alert('Tire uma foto primeiro!');
  const ctx = canvas.getContext('2d');
  let imgData = ctx.createImageData(originalImage);
  for(let i=0;i<originalImage.data.length;i+=4){
    let avg=(originalImage.data[i]+originalImage.data[i+1]+originalImage.data[i+2])/3;
    imgData.data[i]=imgData.data[i+1]=imgData.data[i+2]=avg;
    imgData.data[i+3]=255;
  }
  ctx.putImageData(imgData,0,0);
});

// Adicionar sticker
stickerBtns.forEach(btn => {
  btn.addEventListener('click', () => addSticker(btn.textContent));
});

function addSticker(text){
  const st = document.createElement('div');
  st.className='sticker';
  st.textContent=text;
  st.style.left='50%';
  st.style.top='50%';
  stickerLayer.appendChild(st);
  makeDraggable(st);
}

// Tornar stickers arrastáveis
function makeDraggable(el){
  let dragging=false,startX=0,startY=0,origX=0,origY=0;
  el.addEventListener('pointerdown', e=>{
    dragging=true;
    startX=e.clientX; startY=e.clientY;
    const rect=el.getBoundingClientRect();
    origX=rect.left; origY=rect.top;
    el.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove', e=>{
    if(!dragging) return;
    const dx=e.clientX-startX;
    const dy=e.clientY-startY;
    el.style.left = (origX+dx-canvas.getBoundingClientRect().left) + 'px';
    el.style.top = (origY+dy-canvas.getBoundingClientRect().top) + 'px';
  });
  el.addEventListener('pointerup', ()=>dragging=false);
  el.addEventListener('dblclick', ()=>el.remove());
}

// Desenhar stickers no canvas
function drawStickers(){
  const ctx = canvas.getContext('2d');
  Array.from(stickerLayer.children).forEach(st=>{
    const left=parseFloat(st.style.left)||0;
    const top=parseFloat(st.style.top)||0;
    const fontSize=parseFloat(getComputedStyle(st).fontSize)||48;
    ctx.font=`${fontSize}px serif`;
    ctx.lineWidth = Math.max(2,fontSize*0.06);
    ctx.strokeStyle='rgba(0,0,0,0.4)';
    ctx.strokeText(st.textContent,left,top);
    ctx.fillText(st.textContent,left,top);
  });
}

// Loop para vídeo com stickers
function drawLoop(){
  if(!recording) return;
  const ctx = canvas.getContext('2d');
  canvas.width=video.videoWidth;
  canvas.height=video.videoHeight;
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  drawStickers();
  requestAnimationFrame(drawLoop);
}
