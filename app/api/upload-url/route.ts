import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import { cleanEventId, getEvent } from "../../lib/events";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

export async function POST(request: Request) {
  const { fileType, eventId } = await request.json();
  const id = cleanEventId(eventId);

  if (!ALLOWED_TYPES.includes(fileType)) {
    return NextResponse.json({ error: "Images only" }, { status: 400 });
  }
  if (!(await getEvent(id))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const ext = fileType.split("/")[1];
  const key = `events/${id}/${randomUUID()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: key,
    ContentType: fileType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return NextResponse.json({ uploadUrl, key });
}