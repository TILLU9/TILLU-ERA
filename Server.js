const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files
app.use(express.static(__dirname));

const rooms = {};

io.on('connection', (socket) => {
  socket.on('join', ({ username, room }) => {
    const cleanRoom = room || 'lobby';
    const cleanName = username || 'Anon_' + Math.floor(Math.random() * 1000);

    socket.join(cleanRoom);
    socket.username = cleanName;
    socket.room = cleanRoom;

    if (!rooms[cleanRoom]) rooms[cleanRoom] = new Set();
    rooms[cleanRoom].add(cleanName);

    // Notify room
    io.to(cleanRoom).emit('system', `${cleanName} joined the channel.`);
    io.to(cleanRoom).emit('users', Array.from(rooms[cleanRoom]));
  });

  socket.on('message', (text) => {
    if (!socket.room || !text.trim()) return;
    io.to(socket.room).emit('message', {
      user: socket.username,
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('disconnect', () => {
    if (socket.room && rooms[socket.room]) {
      rooms[socket.room].delete(socket.username);
      io.to(socket.room).emit('system', `${socket.username} left.`);
      io.to(socket.room).emit('users', Array.from(rooms[socket.room]));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
