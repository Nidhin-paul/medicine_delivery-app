const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');

// Load env vars
dotenv.config({ path: './.env' });

// Connect to database
connectDB();

// Route files
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const medicineRoutes = require('./routes/medicines');
const orderRoutes = require('./routes/orders');
const uploadRoutes = require('./routes/upload');

const recognitionRoutes = require('./routes/recognition');

const app = express();

const path = require('path');

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Set static folder
app.use(express.static(path.join(__dirname, 'public')));

// Mount routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/medicines', medicineRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/upload', uploadRoutes);

app.use('/api/v1/recognition', recognitionRoutes);
app.use('/api/v1/settings', require('./routes/settings'));
app.use('/api/v1/superadmin', require('./routes/superadmin'));

// Error Handler
app.use(errorHandler);

const socketio = require('socket.io');
const http = require('http');

const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.set('socketio', io); // Expose io instance to use in controllers/routes

// Run when client connects
io.on('connection', (socket) => {
  console.log('New WS Connection... Socket ID:', socket.id);

  // User joins their own room or admin room based on role sent in query
  const { userId, role } = socket.handshake.query;

  console.log(`Handshake Query - UserID: ${userId}, Role: ${role}`);

  if (userId) {
    socket.join(userId);
    socket.join('all_users'); // Everyone joins this room
    console.log(`User ${userId} joined room ${userId} and all_users`);

    if (role === 'admin') {
      socket.join('admin');
      socket.join('role:admin');
      console.log(`User ${userId} joined admin rooms`);
    } else if (role === 'user') {
      socket.join('role:user');
    } else if (role === 'delivery') {
      socket.join('role:delivery');
    } else if (role === 'superadmin') {
      socket.join('role:superadmin');
      socket.join('admin'); // Superadmin also joins admin room
    }
  } else {
    console.log('No userId in handshake query, not joining specific rooms.');
  }

  // Listen for chatMessage from User
  socket.on('send_message', (msg) => {
    console.log('Received send_message event:', msg);
    // Msg structure: { text, senderId, senderName, timestamp }
    // Send to 'admin' room so all admins see it
    io.to('admin').emit('receive_message', {
      ...msg,
      fromUser: userId || msg.senderId,
      type: 'user_msg'
    });
    console.log(`Emitted receive_message to 'admin' room from user ${userId}`);
  });

  // Listen for admin reply
  socket.on('admin_reply', (msg) => {
    console.log('Received admin_reply event:', msg);
    // Msg structure: { text, targetUserId, timestamp }
    // Send to specific user room
    io.to(msg.targetUserId).emit('receive_message', {
      text: msg.text,
      sender: 'admin',
      type: 'admin_reply'
    });
    console.log(`Emitted admin_reply to user ${msg.targetUserId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(
  PORT,
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`)
);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
