import { NextResponse } from "next/server";
import { S3Client, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = (searchParams.get("eventId") || "demo").replace(/[^a-zA-Z0-9-]/g, "");

  const list = await s3.send(
    new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET_NAME,
      Prefix: `events/${eventId}/`,
      MaxKeys: 100,
    })
  );

  const photos = await Promise.all(
    (list.Contents ?? []).map(async (obj) => ({
      key: obj.Key!,
      url: await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key: obj.Key! }),
        { expiresIn: 600 }
      ),
    }))
  );

  return NextResponse.json({ photos });
}