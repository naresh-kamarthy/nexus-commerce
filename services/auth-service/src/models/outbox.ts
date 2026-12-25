import mongoose, { Schema } from "mongoose";

/**
 * Transactional Outbox (§08) — domain write + this row commit atomically.
 * Relay worker (Phase 9) publishes PENDING rows to RabbitMQ with confirms.
 */
const outboxSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    exchange: { type: String, required: true },
    routingKey: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true }, // full EventEnvelope
    status: { type: String, enum: ["PENDING", "SENDING", "SENT", "FAILED"], default: "PENDING", index: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    sentAt: Date,
    lastError: String,
  },
  { timestamps: true, collection: "outbox" },
);

export const OutboxModel = mongoose.model("Outbox", outboxSchema);

export async function writeOutboxEvent(
  session: mongoose.ClientSession | null,
  exchange: string,
  routingKey: string,
  envelope: Record<string, unknown>,
): Promise<void> {
  const doc = { exchange, routingKey, payload: envelope, eventId: envelope.eventId as string };
  if (session) await OutboxModel.create([doc], { session });
  else await OutboxModel.create(doc);
}
