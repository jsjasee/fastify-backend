import mongoose from "mongoose";

const thumbnailSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    }, // reference the User model since there can be many models in our DB
    videoName: {
      type: String,
      required: true,
    },
    version: {
      type: String,
    },
    image: {
      type: String,
      required: true,
    },
    paid: {
      type: String,
      default: false, // by default our thumbnails are free
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Thumbnail", thumbnailSchema);
