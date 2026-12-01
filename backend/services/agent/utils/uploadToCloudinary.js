
import cloudinary from "../config/cloudinary.js";

export const uploadCloudinary = async (
  filename,
  buffer,
  contentType
) => {
  const isImage = contentType.startsWith("image/");

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "multi-agent-ai",
        public_id: isImage
          ? filename.replace(/\.[^/.]+$/, "")
          : filename,
        resource_type: isImage ? "image" : "raw",
        overwrite: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result.secure_url);
      }
    );

    uploadStream.end(buffer);
  });
};
