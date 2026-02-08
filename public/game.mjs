import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

let players = {};
let myId = null;

socket.on("connect", () => {
  myId = socket.id;
});

// Sync initial state
socket.on("currentPlayers", (serverPlayers) => {
  players = serverPlayers;
  console.log(`players: ${JSON.stringify(players)}`);
});

// Add new players as they join
socket.on("newPlayer", (data) => {
  players[data.id] = data.player;
});

// Update player positions
socket.on("playerMoved", (data) => {
  if (players[data.id]) {
    players[data.id].x = data.x;
    players[data.id].y = data.y;
  }
});

// Remove players
socket.on("playerDisconnected", (id) => {
  delete players[id];
});

// Movement logic
window.addEventListener("keydown", (e) => {
  if (!players[myId]) return;
  const speed = 10;
  const playerDump = new Player(players[myId]);
  switch(e.key) {
    case "ArrowUp":
      playerDump.y - speed > playerDump.radius ?  playerDump.y -= speed : playerDump.y = playerDump.radius
      break;
    case "ArrowDown":
      playerDump.y + speed + playerDump.radius < canvas.height ?  playerDump.y += speed : playerDump.y = canvas.height - playerDump.radius;
      break;
    case "ArrowLeft":
      playerDump.x - speed > playerDump.radius ?  playerDump.x -= speed : playerDump.x = playerDump.radius;
      break;
    case "ArrowRight":
      playerDump.x + speed + playerDump.radius < canvas.width ?  playerDump.x += speed :  playerDump.x = canvas.width - playerDump.radius;
      break;
  };
  players[myId] = playerDump;
  
  // Tell the server we moved
  socket.emit("playerMovement", {
    x: players[myId].x,
    y: players[myId].y,
  });
});

// Game Loop (Rendering)
function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let id in players) {
    const p = players[id];
    p.color = id === myId ? "#d64161" : "#feb236";
    context.fillStyle = p.color;
    context.beginPath();
    context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    context.fill();
    context.fillText(id === myId ? "Me" : "Player", p.x, p.y - 27);
  }
  requestAnimationFrame(draw);
}
draw();
