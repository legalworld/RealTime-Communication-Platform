const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

const connectDb = require("./config/dbConnect");
const bodyParser = require("body-parser");
const authRoute = require("./routes/authRoute");
const chatRoute = require("./routes/chatRoute");
const statusRoute = require("./routes/statusRoute");
const http = require("http");
const initializedSocket = require("./services/socketService");

const PORT = process.env.PORT;
const app = express();

const corsOption = {
  origin: process.env.FRONTEND_URL,
  credentials: true,
};

app.use(cors(corsOption));

// * Middleware
app.use(express.json()); // this helps the server to parse the data send by user in the req body...
app.use(cookieParser()); // this parse token on every req...
app.use(bodyParser.urlencoded({ extended: true }));

// * database connection
connectDb();

// * create server
const server = http.createServer(app);
const io = initializedSocket(server);

// * apply socket middleware before routes...
app.use((req, res, next) => {
  req.io = io;
  req.socketUserMap = io.socketUserMap;
  next();
});

//* Routes
app.use("/api/auth", authRoute);
app.use("/api/chats", chatRoute);
app.use("/api/status", statusRoute);

server.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});

// for socket we use http's server, not express's server...

// whenever we call any api, before that the socket middleware function will
// run...
