import Thumbnail from "../models/thumbnail.js";
import path from "node:path"; // nodejs
import fs from "node:fs"; // nodejs
import { pipeline } from "node:stream"; // nodejs
import util from "util"; // nodejs
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// what is pipeline? what is util?
// multipart allows us to attach files in the requests
const pipelineAsync = util.promisify(pipeline); // i dont understand this

export const createThumbnail = async (request, reply) => {
  try {
    const parts = request.parts(); // what is this parts? it is iteratable?
    let fields = {}; // this is the normal fields in our form?
    let filename;

    // 1. handle the parts? (its a stream of data that keeps coming in, like that chatgpt text that keeps rendering.)
    for await (const part of parts) {
      if (part.file) {
        // if it is a file do something
        filename = `${Date.now()}-${part.filename}`;
        const saveTo = path.join(
          __dirname, // where you are at currently (we added 2 lines of code at the top since __dirname is the commonJS syntax aka the require().., we need to convert them to ES friendly form, aka the import... form)
          "..", // you are going 1 directory up
          "uploads", // go into the uploads folder
          "thumbnails", // then into thumbnails folder
          filename,
        );

        await pipelineAsync(part.file, fs.createWriteStream(saveTo));
      } else {
        fields[part.fieldname] = part.value;
      }
    }

    const thumbnail = new Thumbnail({
      user: request.user.id,
      videoName: fields.videoName,
      version: fields.version,
      image: `/uploads/thumbnails/${filename}`,
      paid: fields.paid === "true",
    });

    await thumbnail.save();
    reply.code(201).send(thumbnail);
  } catch (error) {
    reply.send(error);
  }
};

export const getThumbnails = async (request, reply) => {
  try {
    const thumbnails = await Thumbnail.find({ user: request.user.id }); // make sure the request.user.id is of type ObjectId (the mongoose one)?? how to check? where in the code do i know that i have attached a user to the request? in postman?
    return reply.send(thumbnails);
  } catch (error) {
    reply.send(error);
  }
};

export const getThumbnailById = async (request, reply) => {
  try {
    // validate it first
    const thumbnail = await Thumbnail.findOne({
      _id: request.params.id,
      user: request.user.id,
    });

    if (!thumbnail) {
      return reply.notFound("Thumbnail not found.");
    }

    reply.send(thumbnail);
  } catch (error) {
    reply.send(error);
  }
};

export const updateThumbnailById = async (request, reply) => {
  try {
    const updatedData = request.body; // when testing in postman, make sure you send it as a raw -> json format
    const updatedThumbnail = await Thumbnail.findByIdAndUpdate(
      {
        _id: request.params.id, // should validate this first
        user: request.user.id,
      },
      updatedData,
      { new: true },
    );

    if (!updatedThumbnail) {
      return reply.notFound("Thumbnail not found");
    }
    reply.send(updatedThumbnail);
  } catch (error) {
    reply.send(error);
  }
};

export const deleteThumbnailById = async (request, reply) => {
  try {
    const thumbnail = await Thumbnail.findOneAndDelete({
      _id: request.params.id, // should validate this first
      user: request.user.id,
    });

    // delete the thumbnail from database
    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }

    // delete the thumbnail FILE
    const filepath = path.join(
      __dirname, // where you are at currently
      "..", // you are going 1 directory up
      "uploads", // go into the uploads folder
      "thumbnails", // then into thumbnails folder
      path.basename(thumbnail.image), // thumbnail.image stores the filepath on the database.
    );

    // this is the old style, use the new promise style
    // fs.unlink(filepath, (err) => {
    //   if (err) fastify.log.error(err);
    // });
    await fs.promises.unlink(filepath);

    reply.send({ message: "Thumbnail deleted." });
  } catch (error) {
    reply.send(error);
  }
};

export const deleteAllThumbnails = async (request, reply) => {
  // additonal feature -> can limit this to admins only
  try {
    // find all the thumbnails for that user
    const thumbnails = await Thumbnail.find({
      user: request.user.id,
    });

    // removes all the related thumbnails for that user from the database.
    await Thumbnail.deleteMany({ user: request.user.id });

    // loop it one by one, but no need the await loop because it is not streaming, files are alr on our system
    for (const thumbnail of thumbnails) {
      const filepath = path.join(
        __dirname, // where you are at currently
        "..", // you are going 1 directory up
        "uploads", // go into the uploads folder
        "thumbnails", // then into thumbnails folder
        path.basename(thumbnail.image), // thumbnail.image stores the filepath on the database.
      );

      await fs.promises.unlink(filepath);
    }

    reply.send({ message: "All thumbnails for this user has been deleted." });
  } catch (error) {
    reply.send(error);
  }
};
