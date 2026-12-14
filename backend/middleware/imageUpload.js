const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const multer = require("multer");

const uploads = path.join(__dirname, "..", "uploads");
const staging = path.join(uploads, ".incoming");

function imageExtension(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return ".png";
  if (["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) return ".gif";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return ".webp";
  return null;
}

async function saveImage(file, directory) {
  await fs.promises.mkdir(staging, { recursive: true });
  await fs.promises.mkdir(directory, { recursive: true });
  const id = randomUUID();
  const temporary = path.join(staging, id);
  try {
    const output = fs.createWriteStream(temporary, { flags: "wx" });
    await pipeline(file.stream, output);
    const handle = await fs.promises.open(temporary);
    const header = Buffer.alloc(12);
    let bytesRead;
    try {
      ({ bytesRead } = await handle.read(header));
    } finally {
      await handle.close();
    }
    const extension = imageExtension(header.subarray(0, bytesRead));
    if (!extension) {
      const error = new Error("Upload a JPEG, PNG, GIF, or WebP image");
      error.status = 400;
      throw error;
    }
    const filename = id + extension;
    const destination = path.join(directory, filename);
    await fs.promises.rename(temporary, destination);
    return { destination: directory, filename, path: destination, size: output.bytesWritten };
  } finally {
    await fs.promises.rm(temporary, { force: true });
  }
}

function imageUpload({ subdirectory = "", files = 1, megabytes = 5 } = {}) {
  const directory = path.join(uploads, subdirectory);
  return multer({
    storage: {
      _handleFile(_req, file, callback) {
        saveImage(file, directory).then(info => callback(null, info), callback);
      },
      _removeFile(_req, file, callback) {
        fs.unlink(file.path, callback);
      }
    },
    limits: { fileSize: megabytes * 1024 * 1024, files, fields: 60, parts: files + 60 }
  });
}

const productImages = imageUpload({ files: 11, megabytes: 10 }).fields([
  { name: "mainImage", maxCount: 1 },
  { name: "detailImages", maxCount: 10 }
]);

module.exports = { imageUpload, productImages };
