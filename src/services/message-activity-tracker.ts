import { Client, Message } from "discord.js";
import logger, { isDebugMode } from "../utils/logger.js";
import { MongoConnectionGuard } from "../utils/mongo.js";
import { MessageActivityTracking } from "../models/message-activity-tracking.js";
import { ConfigService } from "./config-service.js";
import { TrackingOptOutService } from "./tracking-opt-out-service.js";

const MAX_RECENT_MESSAGES = 100_000;

/**
 * Tracks text-message activity the same way `VoiceChannelTracker` tracks
 * voice activity: a `messageCreate` listener writes per-(user, guild,
 * channel) counts and a bounded array of lightweight per-message
 * timestamps into the `MessageActivityTracking` collection.
 *
 * This is the data-capture foundation only — it does not surface anything
 * on Rewind or the WebUI. See issue #495.
 */
export class MessageActivityTracker {
  private static instance: MessageActivityTracker;
  private client: Client;
  private mongo = new MongoConnectionGuard("message activity tracker");
  private configService: ConfigService;

  private constructor(client: Client) {
    this.client = client;
    this.configService = ConfigService.getInstance();
  }

  public static getInstance(client: Client): MessageActivityTracker {
    if (!MessageActivityTracker.instance) {
      MessageActivityTracker.instance = new MessageActivityTracker(client);
    }
    return MessageActivityTracker.instance;
  }

  /**
   * Returns true when the given channel ID is listed in
   * `messagetracking.excluded_channels`. Mirrors the comma-separated-ID
   * convention used by `voicetracking.excluded_channels`.
   */
  private async isChannelExcluded(channelId: string): Promise<boolean> {
    try {
      const excludedChannels = await this.configService.get(
        "messagetracking.excluded_channels",
      );

      if (!excludedChannels) return false;

      if (typeof excludedChannels === "string") {
        return excludedChannels
          .split(",")
          .map((id) => id.trim())
          .includes(channelId);
      }

      if (Array.isArray(excludedChannels)) {
        return excludedChannels.includes(channelId);
      }

      return false;
    } catch (error: unknown) {
      logger.error("Error checking excluded message channels:", error);
      return false;
    }
  }

  /**
   * Handle a `messageCreate` event. Writes are gated on
   * `messagetracking.enabled = true`; bot messages, DMs (non-guild
   * messages), members who opted out of tracking, and excluded channels are
   * skipped.
   */
  public async handleMessageCreate(message: Message): Promise<void> {
    // Before the first await (#918): an opt-out or reset that engages while
    // this handler is suspended invalidates its write, even once released.
    const optOuts = TrackingOptOutService.getInstance();
    const since = optOuts.admission();
    try {
      // Master switch — turning this off stops tracking entirely.
      const isEnabled = await this.configService.getBoolean(
        "messagetracking.enabled",
        false,
      );
      if (!isEnabled) {
        return;
      }

      // Ignore bot messages (and our own).
      if (message.author?.bot) {
        return;
      }

      // Guild-scoped only — ignore DMs.
      if (!message.guild) {
        return;
      }

      // Member tracking opt-out (#918). An in-memory lookup, not a query;
      // repeated in `trackWrite` below, which is the check that counts.
      if (optOuts.isOptedOut(message.author.id, message.guild.id)) {
        return;
      }

      const channelId = message.channelId;

      // Skip excluded channels.
      if (await this.isChannelExcluded(channelId)) {
        if (isDebugMode()) {
          logger.info(
            `[DEBUG] Channel ${channelId} is excluded from message tracking`,
          );
        }
        return;
      }

      // Checked again at write time and registered as in flight, so an
      // opt-out landing during the awaits above either stops this write or
      // waits for it to finish.
      await optOuts.trackWrite(
        message.author.id,
        message.guild.id,
        () => this.recordMessage(message),
        since,
      );
    } catch (error: unknown) {
      logger.error("Error handling messageCreate in tracker:", error);
    }
  }

  /**
   * Increments the per-channel and total counters and appends a thin
   * timestamp entry.
   *
   * The steady-state fast path is a single positional `$inc`. When the
   * per-channel counter doesn't exist yet (first message in a channel),
   * the slow path seeds it without risking duplicate `channels[]` entries
   * under concurrency:
   *
   *   1. Upsert the document (unique `(userId, guildId)` index serialises
   *      the rare concurrent first-insert; the duplicate-key loser is
   *      ignored because the document already exists).
   *   2. Push the channel counter only if it isn't already present
   *      (`$ne`). MongoDB applies this per-document atomically, so two
   *      concurrent first messages can't both push the same channel.
   *   3. Positional `$inc` — now guaranteed to match.
   */
  private async recordMessage(message: Message): Promise<void> {
    await this.mongo.ensureConnection();

    const userId = message.author.id;
    const guildId = message.guild!.id;
    const channelId = message.channelId;
    const username = message.author.username;
    const sentAt = message.createdAt ?? new Date();

    // Fast path: the user already has a counter for this channel — bump it.
    const result = await MessageActivityTracking.updateOne(
      { userId, guildId, "channels.channelId": channelId },
      {
        $set: { username, lastMessageAt: sentAt },
        $inc: { totalCount: 1, "channels.$.count": 1 },
        $push: {
          recentMessages: {
            $each: [{ sentAt, channelId }],
            $slice: -MAX_RECENT_MESSAGES,
          },
        },
      },
    );

    if (result.matchedCount > 0) {
      this.logRecorded(username, userId, channelId);
      return;
    }

    // Slow path: first message in this channel for this user.
    // 1. Ensure the document exists.
    try {
      await MessageActivityTracking.updateOne(
        { userId, guildId },
        { $setOnInsert: { userId, guildId } },
        { upsert: true },
      );
    } catch (error: unknown) {
      // A concurrent first-insert may lose the unique-index race; the
      // document now exists either way, so swallow that and rethrow the rest.
      if (!this.isDuplicateKeyError(error)) {
        throw error;
      }
    }

    // 2. Seed the channel counter only if it isn't already present.
    await MessageActivityTracking.updateOne(
      { userId, guildId, "channels.channelId": { $ne: channelId } },
      {
        $push: {
          channels: { channelId, count: 0 },
          recentMessages: { $each: [], $slice: -MAX_RECENT_MESSAGES },
        },
      },
    );

    // 3. Increment the now-guaranteed channel counter.
    await MessageActivityTracking.updateOne(
      { userId, guildId, "channels.channelId": channelId },
      {
        $set: { username, lastMessageAt: sentAt },
        $inc: { totalCount: 1, "channels.$.count": 1 },
        $push: {
          recentMessages: {
            $each: [{ sentAt, channelId }],
            $slice: -MAX_RECENT_MESSAGES,
          },
        },
      },
    );

    this.logRecorded(username, userId, channelId);
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      (error as { code?: number }).code === 11000
    );
  }

  private logRecorded(
    username: string,
    userId: string,
    channelId: string,
  ): void {
    if (isDebugMode()) {
      logger.info(
        `[DEBUG] Recorded message for ${username} (${userId}) in channel ${channelId}`,
      );
    }
  }

  public async initialize(): Promise<void> {
    try {
      await this.mongo.ensureConnection();
      logger.info("MessageActivityTracker initialized");
    } catch (error) {
      logger.error("Error initializing MessageActivityTracker:", error);
      throw error;
    }
  }
}
