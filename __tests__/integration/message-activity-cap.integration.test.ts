import { expect, it } from "@jest/globals";
import type { Client, Message } from "discord.js";
import { describeWithMongo, useRealMongo } from "./mongo-harness.js";
import { MessageActivityTracking } from "../../src/models/message-activity-tracking.js";
import { MessageActivityTracker } from "../../src/services/message-activity-tracker.js";

describeWithMongo("message activity write-time cap", () => {
  useRealMongo();

  it("trims an oversized history on both channel paths without losing totals", async () => {
    const old = { sentAt: new Date("2025-01-01T00:00:00Z"), channelId: "old" };
    const recentMessages = Array.from({ length: 100_001 }, () => old);
    await MessageActivityTracking.collection.insertOne({
      userId: "user",
      guildId: "guild",
      username: "User",
      channels: [{ channelId: "old", count: 100_001 }],
      recentMessages,
      totalCount: 100_001,
      lastMessageAt: old.sentAt,
    });

    const tracker = MessageActivityTracker.getInstance({} as Client);
    (tracker as unknown as { mongo: unknown }).mongo = {
      ensureConnection: async () => undefined,
    };
    const record = (channelId: string, sentAt: Date): Promise<void> =>
      (
        tracker as unknown as { recordMessage: (message: Message) => Promise<void> }
      ).recordMessage({
        author: { id: "user", username: "User" },
        guild: { id: "guild" },
        channelId,
        createdAt: sentAt,
      } as Message);

    const first = new Date("2026-01-01T00:00:00Z");
    const second = new Date("2026-01-02T00:00:00Z");
    await record("old", first);
    let doc = await MessageActivityTracking.findOne({ userId: "user" }).lean();
    expect(doc?.recentMessages).toHaveLength(100_000);
    expect(doc?.recentMessages.at(-1)).toMatchObject({
      sentAt: first,
      channelId: "old",
    });
    expect(doc?.totalCount).toBe(100_002);
    expect(doc?.channels[0].count).toBe(100_002);

    await record("new", second);
    doc = await MessageActivityTracking.findOne({ userId: "user" }).lean();
    expect(doc?.recentMessages).toHaveLength(100_000);
    expect(doc?.recentMessages.slice(-2)).toMatchObject([
      { sentAt: first, channelId: "old" },
      { sentAt: second, channelId: "new" },
    ]);
    expect(doc?.totalCount).toBe(100_003);
    expect(doc?.channels.map(({ channelId, count }) => ({ channelId, count })))
      .toEqual([
        { channelId: "old", count: 100_002 },
        { channelId: "new", count: 1 },
      ]);
    expect(doc?.lastMessageAt).toEqual(second);
  });
});
