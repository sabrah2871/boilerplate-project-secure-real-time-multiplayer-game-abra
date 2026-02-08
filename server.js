require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');
const { default: Player } = require('./public/Player.mjs');

const app = express();

// hiding truthy x-power
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

const server = require('http').createServer(app);
const io = new socket.Server(server);

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

// extra security setting
app.use((req, res, next) => {
  res.set("x-xss-protection", "1; mode=block");

  res.set("Surrogate-Control", "no-store");

  // Standard HTTP/1.1 headers to prevent all caching​
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");

  // Legacy support for HTTP/1.0​
  res.set("Pragma", "no-cache");

  // Sets expiration to a date in the past​
  res.set("Expires", "0");

  next();
});


app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: '*'}));
app.use(helmet.noSniff());

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

let players = {};
let collectibles = {};

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // Create a new player object on connection
  players[socket.id] = new Player({x: 200, y: 200, score:0, id: socket.id});
  // console.log(JSON.stringify(players[socket.id]));

  // Send the current players list to the new player
  socket.emit("currentPlayers", players);

  // Update all other players about the new player
  socket.broadcast.emit("newPlayer", {
    id: socket.id,
    player: players[socket.id],
  });

  // Handle movement updates from clients
  socket.on("playerMovement", (movementData) => {
    // apply XSS prevention
    if (typeof movementData.x != 'number' || typeof movementData.y != 'number') {
      return socket.disconnect();
    };

    if (players[socket.id]) {
      players[socket.id].x = movementData.x;
      players[socket.id].y = movementData.y;
      // Broadcast the move to everyone
      socket.broadcast.emit("playerMoved", {
        id: socket.id,
        x: players[socket.id].x,
        y: players[socket.id].y,
      });
    }
  });

  // Handle disconnection
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    delete players[socket.id];
    io.emit("playerDisconnected", socket.id);
  });
});

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
// const server = app.listen(portNum, () => {
server.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

module.exports = app; // For testing
