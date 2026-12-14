import { NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import { ddb, cleanEventId, getEvent, isAdmin } from "../../lib/events";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});
const TABLE = process.env.DYNAMODB_TABLE!;

// Guests: save a record after uploading
export async function POST(request: Request) {
  const body = await request.json();
  const eventId = cleanEventId(body.eventId);
  const key = String(body.key || "");
  const guestName =
    String(body.guestName || "").trim().slice(0, 50) || "Guest";

  if (!(await getEvent(eventId))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  if (!key.startsWith(`events/${eventId}/`)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const photoId = `${Date.now().toString().padStart(13, "0")}-${randomUUID()}`;

  await ddb.send(
    new PutCommand({
      TableName: TABLE,
      Item: {
        eventId,
        photoId,
        key,
        guestName,
        createdAt: new Date().toISOString(),
      },
    })
  );

  return NextResponse.json({ ok: true, photoId });
}

// Admin only: list photos, newest first
export async function GET(request: Request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const eventId = cleanEventId(searchParams.get("eventId"));

  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "eventId = :e",
      ExpressionAttributeValues: { ":e": eventId },
      ScanIndexForward: false,
      Limit: 100,
    })
  );

  const photos = await Promise.all(
    (result.Items ?? []).map(async (item) => ({
      photoId: item.photoId as string,
      guestName: item.guestName as string,
      createdAt: item.createdAt as string,
      url: await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: process.env.S3_BUCKET_NAME,
          Key: item.key as string,
        }),
        { expiresIn: 600 }
      ),
    }))
  );

  return NextResponse.json({ photos });
}