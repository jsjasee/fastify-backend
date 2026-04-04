import {
  createThumbnail,
  getThumbnails,
  getThumbnailById,
  deleteAllThumbnails,
  deleteThumbnailById,
  updateThumbnailById,
} from "../controllers/thumbnailController.js";

export default async (fastify, options) => {
  // load the preHandler aka the middleware for all the routes
  fastify.register(async function (fastify) {
    fastify.addHook("preHandler", fastify.authenticate); // the hooks here is referring to the preHandler hook / other hooks in the fastify lifecycle page
    // in auth.js in routes, we write it as [fastify.authenticate] because it is a diff syntax

    fastify.post("/", createThumbnail);
    fastify.get("/", getThumbnails);
    fastify.get("/:id", getThumbnailById);
    fastify.put("/:id", updateThumbnailById);
    fastify.delete("/:id", deleteThumbnailById);
    fastify.delete("/", deleteAllThumbnails);
  });
};
