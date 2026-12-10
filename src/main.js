import { Chess } from "chess.js";
import "./style.css";
const game=new Chess();
const SAVE_KEY="ai-chess-arena-game-v1";
const app=document.querySelector("#app");
const icons={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
app.innerHTML=`
<header><div class="brand">♞ AI CHESS ARENA</div><div class="edition">CHAT EDITION</div></header>
<section class="card"><div class="status"><strong id="status">Ход белых</strong><span id="turn">ХОД 1</span></div><div id="board" class="board"></div></section>
<section class="card"><label for="move">Введи координаты хода</label><input id="move" placeholder="E2→E4" autocomplete="off" autocapitalize="characters"><div class="buttons"><button id="submit">Сделать ход</button><button class="secondary" id="undo">Отменить</button><button class="secondary" id="reset">Новая партия</button></div><p class="hint">Формат: E2→E4. Превращение пешки: A7→A8=Q (Q - ферзь, R - ладья, B - слон, N - конь). Рокировка вводится ходом короля.</p><div id="error" class="error"></div><div id="saveStatus" class="hint" aria-live="polite">Автосохранение включено</div></section>
<section class="card"><div class="status"><strong>Расположение фигур</strong><span>КОПИРОВАНИЕ</span></div><p class="hint">Скопируй позиции для передачи ИИ.</p><div class="buttons"><button class="secondary" id="copyWhite">Белые</button><button class="secondary" id="copyBlack">Чёрные</button><button class="secondary" id="copyAll">Все фигуры</button></div><div id="copyStatus" class="hint" aria-live="polite"></div></section><section class="card"><div class="status"><strong>История партии</strong><span id="count">0 полуходов</span></div><pre id="history">Пока ходов нет.</pre></section><footer>Ходы проверяются по официальным правилам шахмат. Партия автоматически сохраняется на этом устройстве.</footer>`;
const $=s=>document.querySelector(s);
function saveGame(){
 try{
  localStorage.setItem(SAVE_KEY,JSON.stringify({pgn:game.pgn(),fen:game.fen(),savedAt:Date.now()}));
  $("#saveStatus").textContent="Партия сохранена на устройстве";
 }catch{
  $("#saveStatus").textContent="Не удалось сохранить партию";
 }
}
function restoreGame(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw)return false;
  const saved=JSON.parse(raw);
  if(typeof saved.pgn!=="string"||!saved.pgn.trim())return false;
  game.loadPgn(saved.pgn);
  return true;
 }catch{
  try{localStorage.removeItem(SAVE_KEY)}catch{}
  return false;
 }
}
function render(){
 const board=$("#board");board.innerHTML="";
 game.board().forEach((row,r)=>row.forEach((piece,c)=>{
  const cell=document.createElement("div");cell.className="cell "+((r+c)%2?"dark":"light");
  if(piece){const span=document.createElement("span");span.className="piece "+(piece.color==="w"?"white":"black");span.textContent=icons[piece.color+piece.type];cell.append(span)}
  if(c===0){const coord=document.createElement("small");coord.textContent=8-r;cell.append(coord)}
  if(r===7){const coord=document.createElement("i");coord.textContent=String.fromCharCode(65+c);cell.append(coord)}
  board.append(cell);
 }));
 $("#status").textContent=game.isCheckmate()?"Мат - победили "+(game.turn()==="w"?"чёрные":"белые"):game.isStalemate()?"Пат - ничья":game.isDraw()?"Ничья":(game.turn()==="w"?"Ход белых":"Ход чёрных")+(game.isCheck()?" · Шах":"");
 $("#turn").textContent="ХОД "+game.moveNumber();
 const h=game.history();$("#history").textContent=h.length?h.reduce((a,m,i)=>{if(i%2===0)a.push((Math.floor(i/2)+1)+". "+m);else a[a.length-1]+="   "+m;return a},[]).join("\n"):"Пока ходов нет.";
 $("#count").textContent=h.length+" полуходов";$("#submit").disabled=game.isGameOver();
 $("#undo").disabled=h.length===0;
}
function submit(){
 $("#error").textContent="";
 const s=$("#move").value.trim().toUpperCase().replace(/\s/g,"").replace("→","").replace("-","");
 const m=s.match(/^([A-H][1-8])([A-H][1-8])(?:=([QRBN]))?$/);
 if(!m){$("#error").textContent="Формат: E2→E4. Для превращения: A7→A8=Q.";return}
 try{game.move({from:m[1].toLowerCase(),to:m[2].toLowerCase(),promotion:(m[3]||"q").toLowerCase()});$("#move").value="";saveGame();render()}
 catch{$("#error").textContent="Недопустимый ход. Проверь координаты и чей сейчас ход."}
}
$("#submit").onclick=submit;$("#move").addEventListener("keydown",e=>{if(e.key==="Enter")submit()});
$("#undo").onclick=()=>{if(game.undo()){saveGame();$("#error").textContent="";render()}};
$("#reset").onclick=()=>{if(!confirm("Начать новую партию? Текущая партия будет заменена."))return;game.reset();$("#move").value="";$("#error").textContent="";saveGame();render()};

function piecePositions(filter){
 const names={k:"король",q:"ферзь",r:"ладья",b:"слон",n:"конь",p:"пешка"};
 const rows=[];
 game.board().forEach((row,r)=>row.forEach((piece,c)=>{
  if(!piece || (filter!=="all" && piece.color!==filter)) return;
  const square=String.fromCharCode(97+c)+(8-r);
  rows.push({color:piece.color,square,name:names[piece.type]});
 }));
 const labels={w:"Белые",b:"Чёрные"};
 const selected=filter==="all"?["w","b"]:[filter];
 return selected.map(color=>{
  const list=rows.filter(p=>p.color===color);
  return labels[color]+":\n"+(list.length?list.map(p=>p.name+" - "+p.square).join("\n"):"фигур нет");
 }).join("\n\n");
}
async function copyPositions(filter){
 const value=piecePositions(filter);
 try{
  await navigator.clipboard.writeText(value);
  $("#copyStatus").textContent="Координаты скопированы. Можно вставить их в чат с ИИ.";
 }catch{
  const area=document.createElement("textarea");area.value=value;document.body.append(area);area.select();
  const ok=document.execCommand("copy");area.remove();
  $("#copyStatus").textContent=ok?"Координаты скопированы.":"Не удалось скопировать. Попробуй ещё раз.";
 }
}
$("#copyWhite").onclick=()=>copyPositions("w");
$("#copyBlack").onclick=()=>copyPositions("b");
$("#copyAll").onclick=()=>copyPositions("all");

const restored=restoreGame();
render();
if(restored)$("#saveStatus").textContent="Предыдущая партия восстановлена";
else saveGame();
