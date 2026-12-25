import { z } from "zod";
import { randomUUID } from "node:crypto";

/**
 * Event envelope — identical for every domain event (§06 doc).
 * `eventVersion` enables schema evolution; consumers upcast old versions.
 */
export const EventEnvelopeSchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.string().min(1), // e.g. "order.confirmed"
  eventVersion: z.number().int().positive(),
  occurredAt: z.string().datetime(),
  correlationId: z.string().min(1),
  causationId: z.string().optional(),
  producer: z.string().min(1), // service name
  aggregate: z.object({
    type: z.string().min(1), // e.g. "Order"
    id: z.string().min(1),
  }),
  payload: z.unknown(), // validated per eventType by EVENT_SCHEMAS
  metadata: z
    .object({
      schema: z.string().min(1), // e.g. "nexus/order/confirmed@1"
    })
    .optional(),
});

export type EventEnvelope<TPayload = unknown> = Omit<
  z.infer<typeof EventEnvelopeSchema>,
  "payload"
> & { payload: TPayload };

/** Build an envelope around a typed payload. */
export function envelope<T>(
  eventType: string,
  eventVersion: number,
  producer: string,
  aggregate: { type: string; id: string },
  payload: T,
  ids: { correlationId: string; causationId?: string },
): EventEnvelope<T> {
  return {
    eventId: randomUUID(),
    eventType,
    eventVersion,
    occurredAt: new Date().toISOString(),
    correlationId: ids.correlationId,
    ...(ids.causationId ? { causationId: ids.causationId } : {}),
    producer,
    aggregate,
    payload,
    metadata: { schema: `nexus/${eventType}@${eventVersion}` },
  };
}
