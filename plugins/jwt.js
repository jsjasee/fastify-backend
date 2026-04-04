// code snippet taken from fastify jwt docs
import fp from "fastify-plugin";
import fastifyJwt from "@fastify/jwt";

export default fp(async function (fastify, opts) {
  fastify.register(fastifyJwt, {
    secret: fastify.config.JWT_SECRET,
  });

  fastify.decorate("authenticate", async function (request, reply) {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });
  // some people prefer to write the function in the fastify.decorate in a file called middlewares.js then import that function in this file then use it OR you can write it here. both approach works
});
