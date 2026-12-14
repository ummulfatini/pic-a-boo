import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

export const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })
);

export const cleanEventId = (v: unknown) =>
  String(v || "").replace(/[^a-zA-Z0-9-]/g, "");

export function isAdmin(request: Request) {
  const pass = process.env.ADMIN_PASSCODE;
  return !!pass && request.headers.get("x-admin-passcode") === pass;
}

export async function getEvent(eventId: string) {
  if (!eventId) return null;
  const res = await ddb.send(
    new GetCommand({ TableName: process.env.EVENTS_TABLE!, Key: { eventId } })
  );
  return res.Item ?? null;
}