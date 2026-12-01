import cloudinary from "../config/cloudinary.js";

export const uploadCloudinary = async (
  filename,
  buffer,
  contentType
) => {
  return new Promise((resolve, reject) => {
    const resourceType = contentType.startsWith("image/")
      ? "image"
      : "raw";

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "multi-agent-ai",
        public_id: filename.replace(/\.[^/.]+$/, ""),
        resource_type: resourceType,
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