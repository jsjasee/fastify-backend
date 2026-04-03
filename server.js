import Fastify from "fastify";
import fastifyEnv from "@fastify/env";
import fastifyCors from "@fastify/cors";
import fastifySensible from "@fastify/sensible";
import { mongoPlugin } from "./plugins/mongodb.js"; // is this correct?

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
  },
};

const options = {
  confKey: "config", // optional, default: 'config'
  schema: schema,
  dotenv: true, // MUST set this to true to make LOAD our own .env files and allow fastify plugin to attach it
};

// REGISTER plugins
const envSetUpResult = await fastify.register(fastifyEnv, options); // register and set up the env FIRST, since mongoPlugin depends on the .env
await fastify.register(fastifyCors);
await fastify.register(fastifySensible);

// REGISTER custom plugins
await fastify.register(mongoPlugin); // fastify auto pass the fastify object into the plugin

// Declare a route ('reply' is equivalent of 'response')
fastify.get("/", function (request, reply) {
  reply.send({ hello: "world" });
});

// Test database connection
fastify.get("/test-db", async (request, reply) => {
  try {
    const mongoose = fastify.mongoose;
    const connectionState = mongoose.connection.readyState;
    console.log("📈 mongoose:", mongoose);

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
    // envSetUpResult.ready((err) => {
    //   if (err) console.error(err);

    //   console.log(fastify.config); // or fastify[options.confKey]
    //   console.log(fastify.getEnvs()); // @fastify/env takes environment variables from process.env, applies schema validation/defaults, and then attaches the validated result to fastify.config.
    //   // here fastify.getEnvs() is attaching those env values to fastify.config
    //   // output: { PORT: 3000 }
    // });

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
