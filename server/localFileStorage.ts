import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

// const UPLOADS_DIR = path.join(process.cwd(), "client", "public", "uploads");

// const isProduction = process.env.NODE_ENV === "production";
// let UPLOADS_DIR: string;
// // const UPLOADS_DIR = isProduction 
// //   ? path.join(process.cwd(), "uploads") || path.join("/var/www/blingsheaven/uploads")
// //   : path.join(process.cwd(), "client", "public", "uploads");

// if (isProduction) {
//   const prodPath = path.join(process.cwd(), "uploads");
//   UPLOADS_DIR = fs.existsSync(prodPath) ? prodPath : "/var/www/blingsheaven/uploads";
// } else {
//   UPLOADS_DIR = path.join(process.cwd(), "client", "public", "uploads");
// }

const uploadsPath = path.join(process.cwd(), "uploads");
export class LocalFileStorageService {
  constructor() {
    this.ensureUploadsDirExists();
  }

  private ensureUploadsDirExists(): void {
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }
  }

  async uploadFile(buffer: Buffer, filename: string, contentType: string): Promise<string> {
    this.ensureUploadsDirExists();

    const ext = path.extname(filename);
    const uniqueFilename = `${randomUUID()}${ext}`;
    const filePath = path.join(uploadsPath, uniqueFilename);

    await fs.promises.writeFile(filePath, buffer);

    return `/uploads/${uniqueFilename}`;
  }

  async deleteFile(filename: string): Promise<void> {
    const filePath = path.join(uploadsPath, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  async fileExists(filename: string): Promise<boolean> {
    const filePath = path.join(uploadsPath, filename);
    return fs.existsSync(filePath);
  }
}
