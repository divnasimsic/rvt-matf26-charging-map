import { execSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { extname } from "node:path";

import {
  S3Client,
  PutObjectCommand
} from "@aws-sdk/client-s3";

const BUCKET = "ev-chargers-local";

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

const s3 = new S3Client({
  region: "us-east-1",
  forcePathStyle: true,
});

async function uploadFiles() {
  // Read all files from the web directory.
  const files = await readdir("web", { withFileTypes: true });

  for (const file of files) {
    if (!file.isFile()) continue;

    const fileName = file.name;
    const extension = extname(fileName).toLowerCase();

    // Upload the file to S3.
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: fileName,
        Body: await readFile(`web/${fileName}`),
        ContentType:
          CONTENT_TYPES[extension] ?? "application/octet-stream",
      })
    );

    console.log("Uploaded:", fileName);
  }

  // Get the API URL from the npm script.
  const info = execSync("npm run url", {
    encoding: "utf-8",
  });

  const match = info.match(/GET\s+(https?:\/\/[^\s]+)/);

  if (!match) {
    throw new Error(
      "Nije pronađena API adresa. Proverite izlaz komande npm run url."
    );
  }

  const apiUrl = match[1];

  // Construct the website URL.
  const pageUrl =
    `http://${BUCKET}.s3-website.localhost:4566/index.html?api=${encodeURIComponent(apiUrl)}`;

  console.log("\nUpload completed!");
  console.log(`Otvorite stranicu: ${pageUrl}`);
}

uploadFiles().catch((error) => {
  console.error("Upload failed:", error);
  process.exitCode = 1;
});