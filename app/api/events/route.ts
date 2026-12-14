import { NextResponse } from "next/server";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomBytes } from "crypto";
import { ddb, cleanEventId, getEvent, isAdmin } from "../../lib/events";

export async function POST(request: Request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = String(body.name || "").trim().slice(0, 80);
  if (!name) {
    return NextResponse.json({ error: "Name required" }, { status: 400 });
  }

  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+/, "")
      .slice(0, 30)
      .replace(/-+$/, "") || "event";
  const eventId = `${slug}-${randomBytes(4).toString("hex")}`;

  await ddb.send(
    new PutCommand({
      TableName: process.env.EVENTS_TABLE!,
      Item: { eventId, name, createdAt: new Date().toISOString() },
      ConditionExpression: "attribute_not_exists(eventId)",
    })
  );

  return NextResponse.json({ eventId, name });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = cleanEventId(searchParams.get("eventId"));
  const event = await getEvent(eventId);

  if (!event) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ eventId, name: event.name as string });
}