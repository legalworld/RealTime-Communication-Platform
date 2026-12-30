// ! for deep study of webSockets--> follow (RFC 6455: The WebSocket Protocol)
// ! for deep study of Socket.io--> follow (Socket.IO)

const { Server } = require("socket.io");
const User = require("../models/User");
const Message = require("../models/Message");
const handleVideoCallEvent = require("./video-call-events");
const socketMiddleware = require("../middleware/socketMiddleware");

// * Map to store online users, and from here we gonna get userId & socketId...
const onlineUsers = new Map();

// * Map to track typing status, from here we will get userId, and it's going to be in a form of a conversation array...
// * in a particular conversation there going to be two users... and the conversation array is going to be boolean ...
const typingUsers = new Map();

const initializedSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL,
      credentials: true, // it will check whether the token is there in the cookie or not...
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    },
    pingTimeout: 60000, // disconnect inactive users or sockets after 60s
  });

  // middleware
  io.use(socketMiddleware);

  // when a new socket connection is established
  io.on("connection", (socket) => {
    console.log(`User Connected: ${socket.id}`);
    let userId = null;

    // ! handle user connection and mark them online in database...
    socket.on("user_connected", async (connectingUserId) => {
      try {
        userId = connectingUserId.toString();

        socket.userId = userId;

        onlineUsers.set(userId, socket.id);
        socket.join(userId); // join a personal room for direct emits...

        // update user status in database...
        await User.findByIdAndUpdate(userId, {
          isOnline: true,
          lastSeen: new Date(),
        });

        // notify all users that this user is now online
        io.emit("user_status", { userId, isOnline: true });
      } catch (error) {
        console.error("Error handling user connection", error);
      }
    });

    // ! return online status of requested user
    socket.on("get_user_status", (requestedUserId, callback) => {
      const isOnline = onlineUsers.has(requestedUserId?.toString());
      callback({
        userId: requestedUserId,
        isOnline,
        lastSeen: isOnline ? new Date() : null, //todo(logic is wrong of lastseen, gonna make it correct after the tutorial)...
      });
    });

    // ! forward message to receiver if online
    socket.on("send_message", async (message) => {
      try {
        const receiverSocketId = onlineUsers.get(
          message.receiver?._id?.toString(),
        );
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive_message", message);
        }
      } catch (error) {
        console.error("error sending message", error);
        socket.emit("message_error", {
          error: "Failed to send message",
        });
      }
    });

    // ! update messages as read and notify sender
    socket.on("message_read", async ({ messageIds, senderId }) => {
      try {
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { $set: { messageStatus: "read" } },
        );

        const senderSocketId = onlineUsers.get(senderId?.toString());
        if (senderSocketId) {
          messageIds.forEach((messageId) => {
            io.to(senderSocketId).emit("message_status_update", {
              messageId,
              messageStatus: "read",
            });
          });
        }
      } catch (error) {
        console.error("Error updating message read status", error);
      }
    });

    // ! handle typing start event & auto-stop after 3s
    socket.on("typing_start", ({ conversationId, receiverId }) => {
      if (!userId || !conversationId || !receiverId) return;

      if (!typingUsers.has(userId)) typingUsers.set(userId, {});

      const userTyping = typingUsers.get(userId);

      userTyping[conversationId] = true;

      // * clear any existing timeout
      if (userTyping[`${conversationId}_timeout`]) {
        clearTimeout(userTyping[`${conversationId}_timeout`]);
      }

      // * auto-stop after 3s
      userTyping[`${conversationId}_timeout`] = setTimeout(() => {
        userTyping[conversationId] = false;
        socket.to(receiverId).emit("user_typing", {
          userId,
          conversationId,
          isTyping: false,
        });
      }, 3000);

      // * notify receiver
      socket.to(receiverId).emit("user_typing", {
        userId,
        conversationId,
        isTyping: true,
      });
    });

    // ! handle typing stop
    socket.on("typing_stop", ({ conversationId, receiverId }) => {
      if (!userId || !conversationId || !receiverId) return;
      if (typingUsers.has(userId)) {
        const userTyping = typingUsers.get(userId);
        userTyping[conversationId] = false;
        if (userTyping[`${conversationId}_timeout`]) {
          clearTimeout(userTyping[`${conversationId}_timeout`]);
          delete userTyping[`${conversationId}_timeout`];
        }
      }

      socket.to(receiverId).emit("user_typing", {
        userId,
        conversationId,
        isTyping: false,
      });
    });

    // ! add or update reaction on message
    socket.on(
      "add_reaction",
      async ({ messageId, emoji, userId: reactionUserId }) => {
        try {
          const message = await Message.findById(messageId);
          if (!message) return;

          // The socket user is the server-side identity. Fall back to the
          // payload only when the socket has not set it (for compatibility).
          const reactingUserId = (userId || reactionUserId)?.toString();
          if (!reactingUserId) return;
          if (!Array.isArray(message.reactions)) message.reactions = [];

          const existingIndex = message.reactions.findIndex(
            (r) => r?.user != null && r.user.toString?.() === reactingUserId,
          );

          if (existingIndex > -1) {
            const existing = message.reactions[existingIndex];
            if (existing.emoji === emoji) {
              // * remove same reaction
              message.reactions.splice(existingIndex, 1);
            } else {
              // * change emoji
              message.reactions[existingIndex].emoji = emoji;
            }
          } else {
            // * add new reaction
            message.reactions.push({ user: reactingUserId, emoji });
          }

          await message.save();

          const populatedMessage = await Message.findOne(message?._id)
            .populate("sender", "username profilePicture")
            .populate("receiver", "username profilePicture")
            .populate("reactions.user", "username");

          const reactionUpdated = {
            messageId,
            reactions: populatedMessage.reactions,
          };

          const senderSocket = onlineUsers.get(
            populatedMessage.sender._id.toString(),
          );
          const receiverSocket = onlineUsers.get(
            populatedMessage.receiver?._id.toString(),
          );

          if (senderSocket)
            io.to(senderSocket).emit("reaction_update", reactionUpdated);

          if (receiverSocket)
            io.to(receiverSocket).emit("reaction_update", reactionUpdated);
        } catch (error) {
          console.log("Error handling Reactions", error);
        }
      },
    );

    // ! handle video call events
    handleVideoCallEvent(socket, io, onlineUsers);

    // ! handle disconnection and mark user offline
    const handleDisconnected = async () => {
      if (!userId) return;

      try {
        onlineUsers.delete(userId);

        // * clear all typing timeouts
        if (typingUsers.has(userId)) {
          const userTyping = typingUsers.get(userId);
          Object.keys(userTyping).forEach((key) => {
            if (key.endsWith("_timeout")) clearTimeout(userTyping[key]);
          });

          typingUsers.delete(userId);
        }

        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          lastSeen: new Date(),
        });

        io.emit("user_status", {
          userId,
          isOnline: false,
          lastSeen: new Date(),
        });

        socket.leave(userId);
        console.log(`user ${userId} disconnected`);
      } catch (error) {
        console.error("error handling disconnection", error);
      }
    };

    // ! Disconnect event...
    socket.on("disconnect", handleDisconnected);
  });

  // ! attatch the online user map to the socket server for external user

  io.socketUserMap = onlineUsers;
  return io;
};

module.exports = initializedSocket;
