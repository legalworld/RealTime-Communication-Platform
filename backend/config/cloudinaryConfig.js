// to store file, we have something called multer...
// and it's a middleware...
// with the help of multer we send the file in cloudinary...

// we first upload the file locally with the help of multer, then we upload it to cloudinary via multer...

// *-----------------------------------------------------

const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const dotenv = require("dotenv");
const fs = require("fs");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadFileToCloudinary = (file) => {
  const options = {
    resource_type: file.mimetype.startsWith("video") ? "video" : "image",
  };

  return new Promise((resolve, reject) => {
    const uploader = file.mimetype.startsWith("video")
      ? cloudinary.uploader.upload_large
      : cloudinary.uploader.upload;
    // uploader(file.path, options, (error, result) => {
    //   fs.unlink(file.path, () => {});
    //   if (error) {
    //     return reject(error);
    //   }
    //   resolve(result);
    // });

    uploader(file.path, options, (error, result) => {
      fs.unlink(file.path, () => {});

      if (error) {
        console.log("Cloudinary error:", error);
        console.log("HTTP status:", error.http_code);
        console.log("Message:", error.message);
        console.log("Response:", error.response);
        console.log(
          "Cloudinary error header:",
          error.response?.headers?.["x-cld-error"],
        );

        return reject(error);
      }

      resolve(result);
    });
  });
};

// to make file in local we use dest...
const multerMiddleware = multer({ dest: "uploads/" }).single("media");

module.exports = {
  multerMiddleware,
  uploadFileToCloudinary,
};
