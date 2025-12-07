// Complete WebRTC Signaling Server with Express and Socket.IO
// This server handles connection negotiation between peers

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Store rooms and users
const rooms = new Map();

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Serve admin.html with password protection
app.get('/admin.html', (req, res) => {
  const auth = req.headers.authorization;
  
  if (!auth) {
    res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
    return res.status(401).send('Authentication required');
  }
  
  const credentials = Buffer.from(auth.split(' ')[1], 'base64').toString();
  const [username, password] = credentials.split(':');
  
  if (username === 'admin' && password === 'admin123') {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  } else {
    res.set('WWW-Authenticate', 'Basic realm="Admin Area"');
    res.status(401).send('Authentication failed');
  }
});

// Handle Socket.IO connections
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle joining a room
  socket.on('join-room', () => {
    // Find an available room or create a new one
    let roomId = null;
    let isInitiator = false;

    // Look for a room with only one user
    for (const [id, users] of rooms.entries()) {
      if (users.length === 1) {
        roomId = id;
        users.push(socket.id);
        isInitiator = false;
        break;
      }
    }

    // If no room found, create a new one
    if (!roomId) {
      roomId = generateRoomId();
      rooms.set(roomId, [socket.id]);
      isInitiator = true;
    }

    // Join the room
    socket.join(roomId);
    socket.roomId = roomId;

    // Notify the user
    socket.emit('room-joined', { roomId, isInitiator });

    // If this user joined an existing room, notify the other user
    if (!isInitiator) {
      const otherUser = rooms.get(roomId)[0];
      socket.to(otherUser).emit('partner-joined');
    }

    console.log(`User ${socket.id} joined room ${roomId} as ${isInitiator ? 'initiator' : 'participant'}`);
  });

  // Handle leaving a room
  socket.on('leave-room', () => {
    if (socket.roomId) {
      const roomId = socket.roomId;
      const users = rooms.get(roomId);
      
      if (users) {
        // Remove user from room
        const index = users.indexOf(socket.id);
        if (index > -1) {
          users.splice(index, 1);
        }

        // If room is empty, delete it
        if (users.length === 0) {
          rooms.delete(roomId);
        } else {
          // Notify the other user that their partner left
          socket.to(users[0]).emit('partner-left');
        }
      }

      socket.leave(roomId);
      socket.roomId = null;
      console.log(`User ${socket.id} left room ${roomId}`);
    }
  });

  // Handle offer
  socket.on('offer', (data) => {
    if (socket.roomId) {
      const users = rooms.get(socket.roomId);
      if (users && users.length === 2) {
        const partner = users.find(id => id !== socket.id);
        if (partner) {
          socket.to(partner).emit('offer', data);
        }
      }
    }
  });

  // Handle answer
  socket.on('answer', (data) => {
    if (socket.roomId) {
      const users = rooms.get(socket.roomId);
      if (users && users.length === 2) {
        const partner = users.find(id => id !== socket.id);
        if (partner) {
          socket.to(partner).emit('answer', data);
        }
      }
    }
  });

  // Handle ICE candidates
  socket.on('ice-candidate', (data) => {
    if (socket.roomId) {
      const users = rooms.get(socket.roomId);
      if (users && users.length === 2) {
        const partner = users.find(id => id !== socket.id);
        if (partner) {
          socket.to(partner).emit('ice-candidate', data);
        }
      }
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.roomId) {
      const roomId = socket.roomId;
      const users = rooms.get(roomId);
      
      if (users) {
        // Remove user from room
        const index = users.indexOf(socket.id);
        if (index > -1) {
          users.splice(index, 1);
        }

        // If room is empty, delete it
        if (users.length === 0) {
          rooms.delete(roomId);
        } else {
          // Notify the other user that their partner left
          socket.to(users[0]).emit('partner-left');
        }
      }

      socket.leave(roomId);
    }
  });
});

// Generate a random room ID
function generateRoomId() {
  return 'room_' + Math.random().toString(36).substr(2, 9);
}

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
  console.log(`Access the application at http://localhost:${PORT}`);
});