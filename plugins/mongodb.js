import fp from "fastify-plugin";
import mongoose from "mongoose";

// is this code exporting our own plugins? so we can use it anywhere?
export const mongoPlugin = fp(async (fastify, options) => {
  try {
    // console.log(fastify);

    await mongoose.connect(
      `${fastify.config.MONGODB_URI}/${fastify.config.DB_NAME}`,
    );

    // what is this decorators?
    fastify.decorate("mongoose", mongoose); // we set our key as 'mongoose' then value is the mongoose..??? is this like zustand, global variable?? no zustand is for react, so we don't have to pass our variables (the states) into components, the code can access the state from anywhere as long as they access the 'store' from zustand.

    // in this case, decorators is just attaching the 'mongoose' obj to fastify, so we can get 'fastify.mongoose' later on. we need mongoose because it holds an active connection to our mongoDB when mongoDB is connected.
    fastify.log.info("MONGODB connected!");
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
});
