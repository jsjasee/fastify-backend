import {
  register,
  login,
  forgotPassword,
  resetPassword,
  logout,
} from "../controllers/authController.js";

export default async function (fastify, options) {
  fastify.post("/register", register); // shorthand approach to declare the route
  fastify.post("/login", login);
  fastify.post("/forgot-password", forgotPassword);
  fastify.post("/reset-password/:token", resetPassword);

  // not everyone should be logged out, only those that are logged in can log out. we want to use a pre-handler here aka middleware. check fastify jwt docs
  // we also need to control fastify.authenticate - write a plugin for this.
  fastify.post("/logout", { preHandler: [fastify.authenticate] }, logout);
  // for the logout route we are not using cookies for jwt, we are using headers.
  // we must attach the access token to the headers as like 'bearer token' for it to work. should be handled on client/frontend side but take note when testing in postman
}
