import { describe, it, expect } from "vitest";
import { envelope, EventEnvelopeSchema, EVENT_SCHEMAS } from "./index.js";

const oid = "0123456789abcdef01234567";

describe("event envelope", () => {
  it("produces a schema-valid envelope", () => {
    const env = envelope(
      "order.created",
      1,
      "order-service",
      { type: "Order", id: oid },
      { orderId: oid },
      { correlationId: "corr-1" },
    );
    expect(EventEnvelopeSchema.safeParse(env).success).toBe(true);
    expect(env.eventType).toBe("order.created");
    expect(env.metadata?.schema).toBe("nexus/order.created@1");
  });
});

describe("EVENT_SCHEMAS", () => {
  it("covers every event type used by the platform", () => {
    // §8 required events must all be present
    const required = [
      "user.registered",
      "seller.approved",
      "product.created",
      "inventory.reserved",
      "inventory.released",
      "inventory.transferred",
      "order.created",
      "order.confirmed",
      "order.delivered",
      "payment.initiated",
      "payment.succeeded",
      "payment.failed",
      "shipment.created",
      "refund.initiated",
      "refund.completed",
    ];
    for (const t of required) {
      expect(EVENT_SCHEMAS).toHaveProperty(t);
    }
  });

  it("rejects invalid payloads", () => {
    const bad = EVENT_SCHEMAS["order.created"].safeParse({ orderId: "not-an-objectid" });
    expect(bad.success).toBe(false);
  });
});
