import Fastify from "fastify";
import fastifyEnv from "@fastify/env";
import fastifyCors from "@fastify/cors";
import fastifySensible from "@fastify/sensible";
import { mongoPlugin } from "./plugins/mongodb.js";
import jwt from "./plugins/jwt.js";
import fastifyJwt from "@fastify/jwt";
import authRoutes from "./routes/auth.js";
import thumbnailRoutes from "./routes/thumbnail.js";
import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const fastify = Fastify({
  logger: true,
});

// in Fastify you must define the schema first
const schema = {
  type: "object",
  required: ["PORT", "MONGODB_URI", "JWT_TOKEN"], // PORT is compulsory key in .env
  properties: {
    PORT: {
      type: "string",
      default: "3000",
    },
    MONGODB_URI: {
      type: "string",
      default: "",
    },
    JWT_TOKEN: {
      type: "string",
    },
    JWT_SECRET: {
      type: "string",
    },
    DB_NAME: {
      type: "string",
    },
  },
};

const options = {
  confKey: "config", // optional, default: 'config'
  schema: schema,
  dotenv: true, // MUST set this to true to make LOAD our own .env files and allow fastify plugin to attach it
};

// REGISTER plugins
await fastify.register(fastifyEnv, options); // register and set up the env FIRST, since mongoPlugin depends on the .env
await fastify.register(fastifyCors);
await fastify.register(fastifySensible);
await fastify.register(fastifyMultipart);
await fastify.register(fastifyStatic, {
  root: path.join(__dirname, "uploads"), // this is our file folder name that we are exposing in our app, usually its 'public' but here we set it as 'uploads'
  prefix: "/uploads/", // optional: default '/'
  constraints: { host: "example.com" }, // optional: default {}
});

// note that we configured the jwt plugin in our jwt.js, not in server.js

// REGISTER custom plugins
await fastify.register(mongoPlugin); // fastify auto pass the fastify object into the plugin
await fastify.register(jwt);

// register routes
fastify.register(authRoutes, { prefix: "/api/auth" }); // all the routes in authRoutes will have a "/api/auth" in front
fastify.register(thumbnailRoutes, { prefix: "/api/thumbnail" });

// Declare a route ('reply' is equivalent of 'response')
fastify.get("/", function (request, reply) {
  reply.send({ hello: "world" });
});

// Test database connection
fastify.get("/test-db", async (request, reply) => {
  try {
    const mongoose = fastify.mongoose;
    const connectionState = mongoose.connection.readyState;
    // console.log("📈 mongoose:", mongoose);

    let status = "";
    switch (connectionState) {
      case 0:
        status = "disconnected";
        break;
      case 1:
        status = "connected";
        break;
      case 2:
        status = "connecting...";
        break;
      case 3:
        status = "disconnecting...";
        break;

      default:
        status = "unknown";
    }
    reply.send({ database: status });
  } catch (error) {
    fastify.log.error(error);
    reply.send(500).send({ error: "failed to connect to mongDB" });
    process.exit(1);
  }
});

// Run the server
const start = async () => {
  try {
    await fastify.listen({ port: fastify.config.PORT });
    fastify.log.info(
      `Server is running at http://localhost:${fastify.config.PORT}`, // you must use dotenv to make fastify read your .env file, otherwise it is undefined OR use fastify env plugin
    );
  } catch (err) {
    fastify.log.error(err);
    process.exit(1); // nodeJS code
  }
};

start(); // RUN THIS FUNCTION OTHERWISE SERVER WILL NOT START.
