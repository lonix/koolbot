# KoolBot Settings Reference

Complete configuration reference for all KoolBot settings.

> **Important:** KoolBot has a **two-tier** configuration model.
>
> - **Bootstrap settings** live in `.env`. Edit the file on the host and
>   restart the bot to apply. The Web UI surfaces these read-only on its
>   **Bootstrap** page; they are never editable from the browser.
> - **Feature settings** live in MongoDB and are edited exclusively
>   through the **Web UI**'s Settings, Permissions, Setup Wizard, and
>   per-feature pages. Run `/config` (administrators) in Discord to get a single-use
>   sign-in link.
>
> Legacy `/config set` / `/permissions add` / `/setup wizard` etc. slash
> commands have been removed — the Web UI is the only admin surface.
> See [WEBUI.md](WEBUI.md).
>
> **Important:** Most features are **disabled by default** for safety.
> Turn them on from the Web UI's Settings page once the bot is running.

---

## 📋 Table of Contents

- [Environment Variables](#-environment-variables) — `.env` (bootstrap, read-only in Web UI)
- [Command Enablement](#-command-enablement) — Enable/disable commands
- [Setup Wizard](#-setup-wizard)
- [Quote System](#-quote-system)
- [Notices System](#-notices-system)
- [Poll System](#️-poll-system)
- [Voice Channel Management](#-voice-channel-management)
- [Voice Activity Tracking](#-voice-activity-tracking)
- [Voice Channel Cleanup](#-voice-channel-cleanup)
- [Message Tracking](#-message-tracking)
- [Reaction Tracking](#-reaction-tracking)
- [Name History](#-name-history)
- [Announcements](#-announcements)
- [Achievements System](#-achievements-system)
- [Milestone Celebrations](#-milestone-celebrations)
- [Weekly Digest](#-weekly-digest)
- [Rewind (Year-in-Review)](#-rewind-year-in-review)
- [Birthdays](#-birthdays)
- [Welcome Messages](#-welcome-messages)
- [Rules Acceptance](#-rules-acceptance)
- [Events](#-events)
- [LFG (Looking for Group)](#-lfg-looking-for-group)
- [Reminders](#-reminders)
- [Tickets](#-tickets)
- [Privacy & Data Export](#-privacy--data-export)
- [Moderation](#-moderation)
- [Reaction Roles](#-reaction-roles)
- [Leaderboard Role Rewards](#-leaderboard-role-rewards)
- [Rate Limiting](#-rate-limiting)
- [Permissions & Access Control](#-permissions--access-control)
- [Configuration Management](#-configuration-management) — Using the Web UI
- [Quick Reference](#-quick-settings-reference) — All settings table

---

## 🔐 Environment Variables

These settings live in `.env` only. Editing them requires editing the
file on the host and restarting the bot. The Web UI's **Bootstrap** page
surfaces them read-only for diagnostics; secrets are shown as configured or
unset only, never any part of their value.

### Required for the bot itself

```env
# Discord Bot Credentials (Required)
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_id_here
GUILD_ID=your_guild_id_here

# Database Connection (Required)
MONGODB_URI=mongodb://mongodb:27017/koolbot

# Environment Settings (Optional)
DEBUG=false
NODE_ENV=production
```

### Required when the Web UI is enabled

```env
# Master switch — when true, /admin/* is mounted
WEBUI_ENABLED=true

# Public URL the DM'd sign-in link points at (no trailing slash needed)
WEBUI_BASE_URL=https://bot.example.com

# HMAC key for tokens and cookies — generate with `openssl rand -base64 32`.
# Must be at least 32 bytes long: the bot validates this length at startup
# and refuses to mount the WebUI (and /config refuses to issue links) when
# the secret is shorter, so a weak placeholder like `replace-me` is rejected.
# This is a length check only — always use a randomly generated value.
WEBUI_SESSION_SECRET=replace-me

# Optional tuning (defaults shown)
WEBUI_SESSION_TTL_MINUTES=10
WEBUI_SESSION_LIFETIME_HOURS=24
WEBUI_INACTIVITY_TIMEOUT_MINUTES=30

# Reverse proxy hop count (set to 1 when running behind Caddy/nginx/Traefik)
# WEBUI_TRUST_PROXY=1
```

See [WEBUI.md → Bootstrap environment variables](WEBUI.md#bootstrap-environment-variables)
for full descriptions and threat-model notes.

### Server nickname history (optional)

```env
# Request the privileged GuildMembers intent so the bot is told about server
# nickname changes (used by Name History). Off by default: turning it on
# without first enabling "Server Members Intent" in the Discord developer
# portal makes login fail.
GUILD_MEMBERS_INTENT=false
```

See [Name History](#-name-history).

### Prometheus metrics (optional)

```env
# Master switch — when true, GET /metrics is served on port 3000.
# Disabled by default (the endpoint is 404 until set to true).
METRICS_ENABLED=false

# Optional bearer token. When set, scrapes must send
# `Authorization: Bearer <token>` or receive 401. Leave blank to rely on
# network-level ACLs instead.
# METRICS_TOKEN=replace-with-a-long-random-string
```

See [WEBUI.md → Prometheus / OpenMetrics endpoint](WEBUI.md#prometheus--openmetrics-endpoint)
for the metric list, a Prometheus scrape config, and suggested Grafana panels.

### How to get Discord credentials

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create or select your application
3. Get your credentials:
   - `DISCORD_TOKEN`: Bot tab → Reset Token → Copy
   - `CLIENT_ID`: General Information → Application ID
   - `GUILD_ID`: Right-click your server icon in Discord → Copy ID

**Enable Developer Mode in Discord:** User Settings → Advanced → Developer Mode (toggle on)

### MongoDB URI examples

```env
# Docker Compose (default)
MONGODB_URI=mongodb://mongodb:27017/koolbot

# Local MongoDB
MONGODB_URI=mongodb://localhost:27017/koolbot

# MongoDB with authentication
MONGODB_URI=mongodb://username:password@host:27017/koolbot

# MongoDB Atlas (cloud)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/koolbot
```

### Bootstrap diagnostics

Inside the Web UI, the **Bootstrap** page shows whether each env var is
configured. Secrets show as configured or unset only, never any part of their value. You
can verify the process picked up the values you set without having to
shell into the container.

---

## 🎮 Command Enablement

Enable or disable individual commands from the Web UI's **Settings**
page. **Every command listed below is disabled by default.** `/help`
and `/config` are the exceptions — both are always registered by
`CommandManager` regardless of any config flag, so a fresh install
always has access to the Web UI launcher and help discovery. Neither
has an enablement key in `config-schema.ts` — `command-registry.ts`
declares them with `configKey: null`, so there is nothing to toggle.
`/me` also has no key: it is registered whenever the Web UI is enabled
and at least one `/me/*` surface is on (derived in `src/web/me-surfaces.ts`).

| Setting                      | Default | Description                                                                                                                               |
| ---------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ping.enabled`               | `false` | Enable/disable the `/ping` command                                                                                                        |
| `quotes.enabled`             | `false` | Enable/disable the quote system and the `/quote` command                                                                                  |
| `voicetracking.enabled`      | `false` | Enables `/voicestats` (its `top` and `user` subcommands also need `voicetracking.stats.top.enabled` / `voicetracking.stats.user.enabled`) |
| `voicetracking.seen.enabled` | `false` | Enable/disable the `/seen` command                                                                                                        |
| `aka.enabled`                | `false` | Enable/disable the `/aka` command                                                                                                         |
| `achievements.enabled`       | `false` | Enable/disable the achievements system and the `/achievements` command                                                                    |
| `events.enabled`             | `false` | Enable/disable the events feature and the `/admin/events` page                                                                            |
| `lfg.enabled`                | `false` | Enable/disable the `/lfg` command                                                                                                         |
| `reminders.enabled`          | `false` | Enable/disable the `/remind` command                                                                                                      |
| `moderation.enabled`         | `false` | Enables `/warn`, `/timeout`, `/ban` and `/modlog` together                                                                                |

After changing any `*.enabled` value, click **Reload commands to
Discord** on the Settings page so Discord picks up the change.

---

## 🧙 Setup Wizard

Interactive guided configuration for new operators. Always accessible
from the admin nav — no config key gates it. The wizard:

- Auto-detects existing Discord resources (categories, channels)
- Walks you through each feature step by step
- Validates settings (channels must exist, etc.) before applying
- Sets multiple related settings in one click

---

## 📣 Quote System

Configure the quote management system.

| Setting                     | Default | Description                                                              |
| --------------------------- | ------- | ------------------------------------------------------------------------ |
| `quotes.enabled`            | `false` | Enable/disable the quote system                                          |
| `quotes.channel_id`         | `""`    | Channel ID for quote messages (empty = use command channel)              |
| `quotes.cooldown`           | `60`    | Seconds between quote additions (per user)                               |
| `quotes.max_length`         | `1000`  | Maximum character length for quotes                                      |
| `quotes.delete_roles`       | `""`    | Roles or role groups allowed to delete quotes (see note below)           |
| `quotes.header_enabled`     | `true`  | Show informational header post in quote channel                          |
| `quotes.header_pin_enabled` | `true`  | Pin the header post for easy access                                      |
| `quotes.header_message_id`  | `""`    | Stores header message ID (managed automatically)                         |
| `quotes.clear_on_sync`      | `false` | Wipe and re-post the entire channel on each quote sync                   |
| `quotes.vote_history_days`  | `30`    | Days of timestamped 👍 vote history kept for "quote of the week" ranking |

**Notes:**

- `quotes.channel_id` — If set, all quotes are posted to this channel.
  If empty, quotes post in the channel where the command was used.
- `quotes.delete_roles` — Takes role IDs and role group references (`group:<id>`, or
  `group:<id>+` for that group and every group ranked above it). Pick them on the Quotes or Settings page;
  the picker lists groups ahead of the roles. When empty and the server has a Moderator (stored as `staff`) or Admin
  role group, deletion is limited to those groups. With no such group the behaviour is unchanged.
  A member can always delete a quote they saved themselves.
- `quotes.header_enabled` — Displays a pinned informational header.
  Auto-recreated if deleted.
- `quotes.header_pin_enabled` — Controls whether the header is pinned.
- `quotes.header_message_id` — Managed by the bot.
- `quotes.clear_on_sync` — When enabled, the quote channel is wiped and all
  quotes are re-posted from scratch on each sync. Destructive and slow on large
  collections; leave off unless you need a full rebuild.
- `quotes.vote_history_days` — Individual 👍 reactions are timestamped so the
  weekly recap's "Quote of the Week" can rank by likes gained during the week,
  rather than by the most-liked quote added that week. Records older than this
  many days are pruned; lifetime like/dislike tallies are unaffected. Votes
  cast before this feature shipped have no timing and are not backfilled, so
  the recap falls back to the "added this week" pick until votes accumulate.

---

## 📋 Notices System

Bot-managed protected channel for server notices, rules, and help
information. Notice content (titles, bodies, categories, order) is
managed on the Web UI's **Notices** page; the settings below control
the channel itself.

| Setting                      | Default | Description                                       |
| ---------------------------- | ------- | ------------------------------------------------- |
| `notices.enabled`            | `false` | Enable/disable the notices system                 |
| `notices.channel_id`         | `""`    | Channel ID for notice messages                    |
| `notices.header_enabled`     | `true`  | Show informational header post in notices channel |
| `notices.header_pin_enabled` | `true`  | Pin the header post for easy access               |
| `notices.header_message_id`  | `""`    | Stores header message ID (managed automatically)  |

**Features:**

- **Bot-only channel** — Only bot can post; users can only read
- **Auto-cleanup** — Removes unauthorized messages every 5 minutes
- **Persistent** — Notices stored in MongoDB, survive bot restarts
- **Organized** — Sort by category (Rules, Info, Help, Game Servers, General)
- **Custom order** — Control display order with the `order` field on each notice
- **Rich embeds** — Each notice displayed as a formatted embed with color-coded category

**Notice categories:**

- **General** (📋) — General server information
- **Rules** (📜) — Server rules and guidelines
- **Information** (ℹ️) — Important server info
- **Help** (❓) — Bot feature help and guides
- **Game Servers** (🎮) — Game server connection info

CRUD operations (add, edit, delete, sync) happen on the Web UI's
**Notices** page.

---

## 🗳️ Poll System

Periodic Discord native polls. Poll questions and schedules are managed
on the Web UI's **Polls** page; the settings below are global defaults.

| Setting                                      | Default | Description                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `polls.enabled`                              | `false` | Enable/disable the poll system                                                                                                                                                                                                                                                                                                                                                |
| `polls.default_duration_hours`               | `24`    | Default poll duration (1-768, max 32 days)                                                                                                                                                                                                                                                                                                                                    |
| `polls.cooldown_days`                        | `7`     | Minimum days before reusing the same poll question                                                                                                                                                                                                                                                                                                                            |
| `polls.participation.enabled`                | `false` | Capture per-user "votes cast" (lifetime + per-year + per-ISO-week) and per-poll turnout when users vote on any guild poll. Surfaced (#655) on the `/me/` overview "Poll participation" card, the Rewind `Poll votes cast` stat, the poll-participation accolades (Poll Regular / Poll Devotee), and the weekly recap's "N members voted across M polls this week" line (#816) |
| `polls.participation.weekly_retention_weeks` | `12`    | Weeks of per-member weekly vote counters to keep. Lifetime and per-year totals are never pruned; `0` keeps every week forever                                                                                                                                                                                                                                                 |
| `polls.turnout.retention_days`               | `90`    | Days to keep the per-poll turnout rows (which polls ran, and who voted on them) behind the recap's "across M polls" line; `0` keeps them forever                                                                                                                                                                                                                              |

**Features:**

- **Native polls** — Discord's built-in poll feature
- **Scheduled posting** — Cron-driven automatic polls
- **File or paste import** — Load poll questions from YAML or JSON (upload a file or paste the text)
- **Smart rotation** — Avoids repeating polls within the cooldown
- **Database storage** — Local library of poll questions
- **Role pinging** — Optional role mention when posting
- **Multi-select support** — Polls can accept multiple selections

**Import formats** (Web UI **Polls → Import questions**, file upload or paste):

```yaml
polls:
  - question: "What's your favorite programming language?"
    answers: ["JavaScript", "Python", "Go", "Rust"]
    multiselect: false
    tags: ["tech", "icebreaker"]
```

```json
{
  "polls": [
    {
      "question": "What's your favorite season?",
      "answers": ["Spring", "Summer", "Fall", "Winter"],
      "multiselect": false,
      "tags": ["general"]
    }
  ]
}
```

Schedule CRUD and question CRUD live on the Polls page.

**Smart poll selection:**

1. Excludes polls used within the cooldown
2. Prioritizes lower usage counts
3. Random selection from the least-used eligible polls (the top 20%, but at least 3)
4. Fallback to the oldest-used poll if all are within cooldown

**Notes:**

- Poll questions must have 2-10 answer options (Discord limitation)
- Questions limited to 300 characters (Discord limitation)
- Polls can run for 1 hour to 32 days (768 hours)
- Import copies all polls to the database for local management. Import by URL was removed in 2.0, so no outbound fetch or host allowlist is involved

---

## 🎙 Voice Channel Management

Dynamic voice channel creation and management.

| Setting                                   | Default           | Description                                                                                                                                                                                                         |
| ----------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `voicechannels.enabled`                   | `false`           | Enable dynamic voice channel management                                                                                                                                                                             |
| `voicechannels.category_id`               | `""`              | Discord category ID for managed channels (pick from the dropdown in /admin/settings)                                                                                                                                |
| `voicechannels.cleanup.managed_only`      | `false`           | Only clean up channels KoolBot created (tracked by ID). Turn on when `voicechannels.category_id` is a shared, existing category; off keeps the legacy sweep of every empty voice channel in the category. See below |
| `voicechannels.lobby.channel_id`          | `""`              | Lobby voice channel ID (pick from the dropdown in /admin/voice-channels). Empty = find the lobby by `voicechannels.lobby.name`                                                                                      |
| `voicechannels.lobby.name`                | `"Lobby"`         | Lobby channel name when bot is online                                                                                                                                                                               |
| `voicechannels.lobby.offlinename`         | `"Offline Lobby"` | Lobby channel name when bot is offline                                                                                                                                                                              |
| `voicechannels.lobby.max_rooms`           | `5`               | Rooms one member can open from the lobby per window; `0` = no limit. Past it they stay in the lobby with a notice in its text chat and rejoin to get a room                                                         |
| `voicechannels.lobby.room_window_seconds` | `60`              | Window for `voicechannels.lobby.max_rooms`                                                                                                                                                                          |
| `voicechannels.channel.prefix`            | `"🎮"`            | Prefix for user-created channels                                                                                                                                                                                    |
| `voicechannels.channel.suffix`            | `""`              | Suffix for user-created channels                                                                                                                                                                                    |
| `voicechannels.controlpanel.enabled`      | `true`            | Show interactive control panel in channel text chat                                                                                                                                                                 |
| `voicechannels.presets.enabled`           | `false`           | Enable per-user voice preferences: a channel name pattern plus saved presets (channel name, user limit, bitrate), managed from the control panel's **Presets** button and the `/me/voice` web page                  |
| `voicechannels.presets.max_per_user`      | `3`               | Maximum number of presets a single user can save                                                                                                                                                                    |

### Owner channel status

`voicechannels.owner.grant_status` (default `true`) adds Discord's native **Set
Voice Channel Status** permission to the owner's overwrite in each temporary
room (and moves it to the new owner on a transfer), so the owner can set the
channel status, the topic line under the name, in the Discord client. KoolBot
can only grant a permission it holds: give the KoolBot role **Set Voice Channel
Status**, otherwise the grant is skipped (the adoption readiness check warns).
Nothing is cleared on a transfer.

### Cleaning up only channels KoolBot created

By default KoolBot treats `voicechannels.category_id` as its own: on startup and
every few minutes it deletes every **empty** voice channel in that category,
except the lobby. That is right for a category KoolBot created, and wrong for an
existing category that other bots or permanent voice rooms share (server
adoption, or picking an existing category in Settings).

Turn on `voicechannels.cleanup.managed_only` (Web UI: **Voice Channels** page,
or Settings) for the shared case. Then:

- KoolBot records the ID of every channel it creates (rooms, waiting rooms, the
  lobby) in the database, so the set survives restarts.
- Startup and periodic cleanup delete only empty channels in that set. A foreign
  empty channel in the category is never touched.
- The first time the toggle is on, existing channels in the category whose name
  matches `voicechannels.channel.prefix` / `voicechannels.channel.suffix` are
  adopted as KoolBot-created (so rooms from before the upgrade are not
  orphaned). What was adopted is logged. This runs once per server.
- If the database is unavailable, cleanup is skipped rather than guessing.

Set `voicechannels.lobby.channel_id` to identify the lobby by ID. It survives a
rename (including the offline name) and cannot be confused with another
channel; when empty, or when the channel no longer exists, the lobby is found
by `voicechannels.lobby.name` (and the legacy keys) as before.

### Manual cleanup

Out-of-schedule channel cleanup runs from the Web UI's **Voice Channels**
page (replaces the old `/vc reload` and `/vc force-reload`).

---

## 📊 Voice Activity Tracking

Track user voice channel activity and generate statistics.

| Setting                                       | Default | Description                                                                                                                                                                                   |
| --------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `voicetracking.enabled`                       | `false` | Enable voice channel activity tracking                                                                                                                                                        |
| `voicetracking.stats.top.enabled`             | `false` | Enable `/voicestats top` subcommand                                                                                                                                                           |
| `voicetracking.stats.user.enabled`            | `false` | Enable `/voicestats user` subcommand                                                                                                                                                          |
| `voicetracking.stats.leaderboard_max_results` | `50`    | Server-side cap on how many ranked users `/voicestats top` returns (bounds the aggregation so one request can never materialise the whole collection)                                         |
| `voicetracking.seen.enabled`                  | `false` | Enable `/seen` command for last-seen tracking                                                                                                                                                 |
| `voicetracking.companions.enabled`            | `false` | Persist precise per-companion co-presence seconds and join-order metadata (was-first, who you joined) on each voice session. Data-capture foundation for future Rewind companion stats (#570) |
| `voicetracking.excluded_channels`             | `""`    | Voice channel IDs to exclude from tracking (comma-separated; the Web UI picker lists voice + stage channels)                                                                                  |

### Managing excluded channels

Right-click each **voice** channel in Discord and **Copy ID** (with Developer
Mode enabled), then set `voicetracking.excluded_channels` on the Web UI's
Settings page — the picker lists voice and stage channels — as a
comma-separated list:

```text
123456789012345678,987654321098765432
```

**Common candidates to exclude:**

- AFK channels
- Music bot channels
- Waiting rooms
- Private / admin channels
- Temporary meeting rooms

Excluded channels won't count toward leaderboards or statistics.

---

## ⏰ Announcements

### Voice channel statistics announcements

Automated weekly recap post. The top voice-time leaderboard is the core
section; when their own features are enabled, the recap also includes accolades
earned, the quote of the week, and poll turnout. Each section can be toggled
independently.

| Setting                                             | Default        | Description                                                                                                                                              |
| --------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `voicetracking.announcements.enabled`               | `false`        | Enable the weekly recap                                                                                                                                  |
| `voicetracking.announcements.channel_id`            | `""`           | Discord channel ID where the weekly recap is posted (pick from the dropdown in /admin/settings)                                                          |
| `voicetracking.announcements.schedule`              | `"0 16 * * 5"` | Cron schedule (default: Fridays 4 PM)                                                                                                                    |
| `voicetracking.announcements.include_voice_stats`   | `true`         | Include the top voice-time leaderboard                                                                                                                   |
| `voicetracking.announcements.include_accolades`     | `true`         | Include accolades earned this week (needs achievements + achievement announcements enabled)                                                              |
| `voicetracking.announcements.include_quote_of_week` | `true`         | Include the quote that gained the most likes this week (needs quotes enabled)                                                                            |
| `voicetracking.announcements.include_poll_turnout`  | `true`         | Include how many members voted across how many polls this week, plus the best-attended poll when several ran (needs poll participation tracking enabled) |

To trigger one out of schedule, use the **Post weekly stats now** button
on the Web UI's Announcements page (replaces the old
`/announce-vc-stats`).

### Scheduled announcements

Custom scheduled announcements (managed on the Web UI's **Announcements**
page).

| Setting                 | Default | Description                           |
| ----------------------- | ------- | ------------------------------------- |
| `announcements.enabled` | `false` | Enable scheduled announcements system |

**Features:**

- Schedule custom messages to any channel
- Cron expressions for the schedule
- One-off "Post now" (fire an existing schedule immediately) and a
  "Compose & send once" form (post ad-hoc without storing a cron schedule)
- Embed support with customizable colors
- Dynamic placeholders — server/date tokens (`{server_name}`, `{member_count}`,
  `{online_count}`, `{owner}`, `{boost_count}`, `{boost_tier}`,
  `{channel_count}`, `{role_count}`, `{random_member}`, `{date}`, `{time}`,
  `{day}`, `{month}`, `{year}`) plus locale-independent ISO forms
  (`{date_iso}`, `{time_iso}`, `{datetime_iso}`)
- Persistent across bot restarts

CRUD operations happen on the Announcements page.

---

## 🏆 Achievements System

Persistent accolade system to encourage voice channel participation.

| Setting                                 | Default | Description                                                                                                                                                                 |
| --------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `achievements.enabled`                  | `false` | Enable/disable achievements system                                                                                                                                          |
| `achievements.announcements.enabled`    | `true`  | Include new accolades in weekly announcements                                                                                                                               |
| `achievements.dm_notifications.enabled` | `true`  | Server-wide switch for accolade DMs. Even when on, each user must opt in per-user on `/me/notifications` (off by default) — Koolbot never DMs a member who has not opted in |

**Features:**

- **Persistent accolades** — Permanent badges earned once and kept forever
- **26+ different accolades** — Time milestones, session length, social,
  time-of-day, day-of-week, streak, quote-related, engagement
  (messages/reactions/poll votes)
- **Automatic tracking** — Earned automatically based on voice activity
- **DM notifications** — Users notified immediately when earning badges
- **Weekly announcements** — New accolades announced in voice stats channel
- **View command** — Use `/achievements` to see earned badges

**Notes:**

- Time-based accolades (Night Owl, Early Bird, Weekend Warrior, Weekday
  Warrior) use **UTC** timezone, not the user's local time.
- Weekend / weekday determination uses UTC day of week.

**Requirements:**

- Requires `voicetracking.enabled = true`
- Accolades are checked after each voice session ends
- The **poll-participation accolades** (Poll Regular — 25 votes; Poll Devotee
  — 50 votes) additionally require `polls.participation.enabled = true`. Like
  the quote accolades they are voice-agnostic but are only _evaluated_ on the
  same session-end pass, so a member must end a tracked voice session for the
  count to be re-checked.
- DMs require the user to have DMs enabled for the bot
- **For consecutive-days accolades:** keep
  `voicetracking.cleanup.retention.detailed_sessions_days` at **60 days
  or higher** to preserve enough streak history for the 30-day
  "No-Lifer" badge.

See [COMMANDS.md → /achievements](COMMANDS.md#achievements) for the full
accolade list and usage.

---

## 🎊 Milestone Celebrations

A loud, server-wide shout-out the first time **anyone** crosses a
_marquee_ accolade — the rare, top-tier crossings worth cheering as a
community. Every accolade still gets its usual personal DM (for users
who have opted in on `/me/notifications`) and weekly round-up; this adds
a single extra announcement in a dedicated channel for just the headline
milestones.

| Setting                   | Default | Description                                                                                                      |
| ------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| `celebrations.enabled`    | `false` | Master switch — posts a celebration when a marquee accolade is first earned. Requires `achievements.enabled`     |
| `celebrations.channel_id` | `""`    | Channel where milestone celebrations are posted. Leave empty to disable the post (the accolade is still awarded) |

**Which accolades are "marquee":**

- 🏆 **Voice Master** — 1000 hours in voice (`voice_veteran_1000`)
- 👑 **Voice Legend** — a full year, 8765 hours, in voice (`voice_legend_8765`)
- 💀 **No-Lifer** — a 30-day connection streak (`consistent_month`)
- 🏆 **Quote Legend** — 100 quotes added (`quote_legend`)

**Notes:**

- Reuses the existing accolade award detection (after each voice session
  ends) — nothing new is tracked, and a celebration never fires twice for
  the same user/accolade because accolades are awarded once.
- The post pings the member. Failures (missing channel, missing
  permissions) are logged and never break the underlying award flow.
- The curated marquee list lives in `src/content/accolades.ts`
  (`MILESTONE_ACCOLADES`).

**Requirements:**

- Requires `achievements.enabled = true` (which in turn requires
  `voicetracking.enabled = true`). The celebration is inert without the
  achievements award path that detects the crossing.

---

## 📬 Weekly Digest

Per-user weekly DM that summarises voice activity, leaderboard rank,
streak, and achievements earned in the last 7 days. The digest DM is
**opt-in (off by default)**: a user receives it only after enabling it
on their **/me/notifications** page (no slash command). Koolbot never
DMs a member who has not opted in.

| Setting                       | Default       | Description                                                               |
| ----------------------------- | ------------- | ------------------------------------------------------------------------- |
| `digest.enabled`              | `false`       | Master switch — enables the cron job and DM delivery                      |
| `digest.cron`                 | `"0 9 * * 1"` | Cron schedule (default: Mondays at 09:00 host timezone)                   |
| `digest.min_active_minutes`   | `30`          | Minimum weekly voice minutes a user needs to receive a digest             |
| `digest.streak_min_minutes`   | `30`          | Minutes of weekly activity that count toward the consecutive-weeks streak |
| `digest.include_achievements` | `true`        | Include accolades and achievements earned in the past week                |

**Notes:**

- Requires `voicetracking.enabled = true` so the underlying weekly stats
  exist.
- Per-user opt-in is required before each send: the `prefs.digest`
  field set on `/me/notifications` must be `true` (it defaults to off),
  and a missing row or read error fails closed (no DM).
- Users with DMs closed are silently skipped (same pattern the
  `AchievementsService` already uses).
- A summary row (qualifying / sent / opted-out / DMs closed / failed)
  is posted to the configured `core.cron.channel_id` log channel after
  every run.
- Delta + streak math uses a per-user `DigestState` row that is updated
  after each successful delivery.
- Admins can **preview** the digest (a dry run that sends nothing) or
  **Send now** from the Web UI **Weekly Digest** page (`/admin/digest`)
  — see [WEBUI.md](WEBUI.md#what-the-web-ui-lets-you-do). There is no
  `/digest` slash command.

---

## ✨ Rewind (Year-in-Review)

Per-user year-in-review page at **`/me/rewind`** (also `/me/rewind/:year`
for past years). Renders total voice time, voice time by kind of room
(dynamic, event, permanent, lobby; rooms are never listed by name, and
sessions recorded before the kind was stamped count as "other voice
channels"), top voice companions, peak day, longest session (date and kind
of room, not its name), longest streak, badges earned, annual rank, a
first/best/last weekly-rank journey, text activity, and reaction activity
(given / received). Year picker bottom-anchored to years with data.

**Graceful degradation (#665):** Rewind is an _aggregator_ — every section
is gated on its own source feature and degrades independently, so the page
renders whatever subset of sources happens to be on and simply hides the
rest. It is never blocked or rejected because a source is off (this is the
inverse of a hard dependency — `rewind.enabled` is intentionally **not** in
any `dependsOn`). Per-section gates:

| Rewind section                                                                                 | Source feature             | When the source is off           |
| ---------------------------------------------------------------------------------------------- | -------------------------- | -------------------------------- |
| Voice (total time, companions, peak day, longest session, streak, annual rank, weekly journey) | `voicetracking.enabled`    | Voice stats read as empty / zero |
| Badges (accolades + achievements earned)                                                       | `achievements.enabled`     | Badge section hidden             |
| Text activity                                                                                  | `messagetracking.enabled`  | Text card hidden                 |
| Reaction activity (given / received)                                                           | `reactiontracking.enabled` | Reaction card hidden             |

Each section additionally requires the user to have data for the chosen
year; with the source on but no data, the usual empty-state placeholder is
shown. A recap with only one source enabled (e.g. voice on, everything else
off) still renders cleanly with the remaining sections hidden.

The feature and the end-of-year DM nudge have **separate** switches
(#608). `rewind.enabled` gates the page itself; `rewind.nudge.enabled`
gates the December DM, which also needs the page on (#1292). Following the repo's opt-in
convention, both default to `false` — set `rewind.enabled = true` to
expose the page.

| Setting                | Default          | Description                                                                                                                                                                                          |
| ---------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rewind.enabled`       | `false`          | Master switch for the Rewind feature: the `/me/rewind` page, its data aggregation, and the nav link. When off, `/me/rewind` answers 404 and its tab, card and notification row are not shown (#1292) |
| `rewind.nudge.enabled` | `false`          | Send the one-shot end-of-year DM nudge linking eligible users to `/me/rewind`. Only runs while `rewind.enabled` is on too, since the page it links to answers 404 otherwise (#1292)                  |
| `rewind.cron`          | `"0 10 30 12 *"` | Cron schedule for the nudge (default: Dec 30 at 10:00 host timezone)                                                                                                                                 |
| `rewind.min_minutes`   | `60`             | Minimum annual voice minutes a user needs to receive the nudge                                                                                                                                       |

**Notes:**

- **Upgrade note (#608):** before this change, the single `rewind.enabled`
  key only controlled the nudge and the page was always live. The key now
  gates the _feature_; the nudge moved to `rewind.nudge.enabled`. Installs
  that had set `rewind.enabled = true` keep both the page and the nudge on
  (the nudge reads `rewind.nudge.enabled`, falling back to the old
  `rewind.enabled` value when unset). Installs that never enabled it now
  have the page off by default, in line with every other feature gate.

- The voice section needs `voicetracking.enabled = true` for its session
  data to exist; when off, only that section is empty — the page itself
  still renders (see the graceful-degradation table above). The end-of-year
  nudge, however, is voice-based and still keys off annual voice minutes.
- Per-user opt-in is required before sending each nudge: the
  `prefs.rewind` field set on `/me/notifications` must be `true` (it
  defaults to off), and a missing row or read error fails closed (no DM).
- Users with DMs closed are silently skipped (same pattern the digest
  and `AchievementsService` already use).
- Aggregation is on-demand and not cached in v1. If real data shows
  the queries are too slow, a `RewindCache` collection keyed by
  `(userId, guildId, year)` is the planned follow-up.
- A summary row (qualifying / sent / opted-out / DMs closed / failed)
  is posted to the configured `core.cron.channel_id` log channel after
  every run.

---

## 🎂 Birthdays

Celebrate members' birthdays with a message in a configured channel on
the day — evaluated in **each member's own timezone** — optionally
granting a temporary "birthday" role that is removed automatically.
Members set their birthday on the **`/me/birthday`** page (the year is
optional for privacy); there is no slash command. Admins manage the stored
birthdays, preview the message and run the check on the Web UI **Birthdays**
page (`/admin/birthdays`), which also edits these settings.

| Setting                             | Default                           | Description                                                                                                                                                                          |
| ----------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `birthdays.enabled`                 | `false`                           | Master switch — enables the recurring check and announcements                                                                                                                        |
| `birthdays.cron`                    | `"0 * * * *"`                     | Cron schedule for the check. Hourly by default so the post lands on each member's local day across timezones; a once-daily schedule can miss members far ahead of or behind the host |
| `birthdays.channel_id`              | `""`                              | Channel where birthday messages are posted (required)                                                                                                                                |
| `birthdays.message`                 | `"🎂 Happy birthday, {user}! 🎉"` | Message template. Placeholders: `{user}` (mention), `{username}` (display name, no ping), `{age}` (blank when no birth year is on file)                                              |
| `birthdays.mention`                 | `true`                            | When on, the `{user}` placeholder pings the member; when off, the name shows without a notification                                                                                  |
| `birthdays.role_id`                 | `""`                              | Optional role granted on the birthday, auto-removed later. Roles with Administrator or other powerful permissions, or that back a role group, are refused                            |
| `birthdays.role_duration_hours`     | `24`                              | How long the temporary birthday role is held before the sweep removes it                                                                                                             |
| `birthdays.change_cooldown_seconds` | `300`                             | Minimum seconds between a member changing the month/day of their own birthday (`0` = no cooldown). Saving the same date, or only the year, is never limited                          |

**Notes:**

- The date is evaluated in the member's `/me/timezone` preference
  (falling back to the server timezone when unset, #524), so a birthday
  fires on the member's local day rather than the host's.
- A per-row `lastAnnouncedYear` (keyed to the member's local year) makes
  the announcement idempotent across restarts, DST edges, and the
  sub-daily cron cadence — each member is celebrated once per year.
- Feb 29 birthdays are celebrated on Mar 1 in non-leap years.
- The temporary role's grant time is persisted, so the daily sweep can
  revoke it after the configured duration even across a restart.
- A summary row (announced / roles granted / roles removed / failed) is
  posted to the configured cron log channel after a run that did
  anything (empty hourly ticks are silent).

---

## 👋 Welcome Messages

Greet new members with a message in a configured channel, optionally
pointing them at the self-assign role picker (see
[Reaction Roles](#-reaction-roles)) and the rules channel. There is no slash
command: edit these settings on the Web UI **Settings** page or the Setup
Wizard. The message is posted in the channel only — the bot never DMs new
members unprompted.

> **Requires the Server Members Intent.** Discord only delivers member-join
> events to bots that request the privileged `GuildMembers` intent. Enable
> **Server Members Intent** in the Discord developer portal, then set
> `GUILD_MEMBERS_INTENT=true` in `.env`. Without it the bot logs a startup
> warning when `welcome.enabled` is on and no welcome messages are posted.

| Setting                    | Default                             | Description                                                                                                                                                                                                                                                                                                               |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `welcome.enabled`          | `false`                             | Master switch for welcome messages                                                                                                                                                                                                                                                                                        |
| `welcome.channel_id`       | `""`                                | Channel where welcome messages are posted (required)                                                                                                                                                                                                                                                                      |
| `welcome.message`          | `"👋 Welcome to {server}, {user}!"` | Message template. Placeholders: `{user}` (mention), `{username}` (display name, no ping), `{server}` (server name), `{roles}` (self-assign role picker link, blank when unset), `{rules}` (rules channel mention, blank when unset)                                                                                       |
| `welcome.mention`          | `true`                              | When on, the `{user}` placeholder pings the member; when off, the name shows without a notification                                                                                                                                                                                                                       |
| `welcome.roles_message_id` | `""`                                | Optional reaction-role message, picked from the bot's own reaction-role messages in the Web UI (the stored value is the message ID). With `reactionroles.message_channel_id` set, `{roles}` becomes a jump link to that message; with only the channel set (or "Link the channel instead" chosen) it mentions the channel |
| `welcome.rules_channel_id` | `""`                                | Optional channel mentioned by `{rules}`                                                                                                                                                                                                                                                                                   |

**Notes:**

- Bots and members of other servers are never greeted, and a member who
  leaves and rejoins within a few minutes is greeted once.
- A missing or unreadable channel is logged as a warning and skipped; a
  join never crashes the bot.

---

## 📜 Rules Acceptance

An optional rules / terms-of-service gate. KoolBot posts the rules with an
**Accept** button in a read-only channel; pressing it grants an acceptance role
and records when. Off by default. There is no slash command: edit these
settings on the Web UI **Settings** page or the Setup Wizard, and use the
**Rules** page (`/admin/rules`) to post the message and to preview and apply
the rollout (creating the role, granting it to existing members, gating
channels).

> **Discord's native gate.** Community servers already have Membership
> Screening, a rules channel and Onboarding. Use those there; running both
> means new members accept the rules twice. The KoolBot role is for
> non-Community servers or when you want a custom message or button.

| Setting              | Default                              | Description                                                                                                              |
| -------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `rules.enabled`      | `false`                              | Master switch for the Accept button                                                                                      |
| `rules.channel_id`   | `""`                                 | Channel where the rules message is posted (make it read-only for members)                                                |
| `rules.role_id`      | `""`                                 | Acceptance role granted on Accept; pick an existing role (its holders count as accepted) or create one on the Rules page |
| `rules.message`      | `"Please read the server rules ..."` | Text posted with the button                                                                                              |
| `rules.button_label` | `"I accept the rules"`               | Button text (up to 80 characters)                                                                                        |
| `rules.message_id`   | `""`                                 | Managed by KoolBot: the posted message's ID, read-only. The Rules page button edits it or posts anew if it was deleted   |

When a member accepts, KoolBot stores _accepted at_ (and whether it was by
button or because they already held the role). It is part of the member's
`/me/privacy` export and is deleted by a data reset.

---

## 📅 Events

Schedule server events backed by a **temporary voice channel** — for
servers that don't run static voice channels. Instead of pre-creating a
channel by hand, an admin schedules an event and KoolBot spins up a voice
channel shortly before it starts, announces it with a Discord event link (members mark **Interested** on
Discord's own event card), posts a reminder beforehand,
and deletes the channel once the event ends and empties.

Manage events from the **`/admin/events`** page. Members see them in Discord's Events list and the announcement
channel.

| Setting                           | Default   | Description                                                                                                                       |
| --------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `events.enabled`                  | `false`   | Master switch — enables the feature and the `/admin/events` page                                                                  |
| `events.category_id`              | `""`      | Category the temporary event voice channels are created under (**required** for channels to spin up)                              |
| `events.announcement_channel_id`  | `""`      | Text channel where the event announcement (with the Discord event link) and the pre-start reminder are posted                     |
| `events.timezone`                 | `""`      | IANA zone used to interpret an event's wall-clock start time (e.g. `Europe/London`). Empty falls back to the host/server timezone |
| `events.channel_prefix`           | `"📅"`    | Prefix prepended to the event title when naming the voice channel                                                                 |
| `events.reminder_minutes`         | `30`      | How long before start the reminder is posted. Set to `0` to disable reminders                                                     |
| `events.create_lead_minutes`      | `15`      | How long before start the temporary voice channel is created                                                                      |
| `events.default_duration_minutes` | `120`     | Duration applied to an event when the organiser doesn't specify one                                                               |
| `events.channel_grace_minutes`    | `15`      | How long after an event actually ends (End now counts from the press) the bot waits before deleting its empty channel             |
| `events.recurrence_enabled`       | `true`    | Allow recurring events (weekly / biweekly / monthly). Off = one-off only                                                          |
| `events.native.location`          | see Notes | Location text shown on the native Discord event (max 100 characters)                                                              |
| `events.native.link_room`         | `true`    | Point the native Discord event at the event's main voice room once it is created, instead of the location text                    |
| `events.groups.default_count`     | `2`       | Empty group rows the Groups section of the event form shows up front (1 up to the maximum below)                                  |
| `events.groups.max_count`         | `15`      | The most groups one event may have, at most 25 (a Discord category holds 50 channels)                                             |
| `events.groups.group_label`       | `Team`    | What an event's groups are called when the host picks no word: `Team`, `Squad`, `Room` or `Party`                                 |
| `events.groups.leader_label`      | `Leader`  | What a group leader is called when the host picks no word: `Leader` or `Captain`                                                  |
| `events.max_active_per_host`      | `0`       | The most open events (scheduled or running) a non-admin host may have at once. `0` = no limit; administrators are never limited   |

**Notes:**

- The lifecycle is driven by a once-a-minute scan that decides each
  transition from the stored event (`state`, `reminderSent`, `channelId`),
  so it is **restart-safe** — no work is lost if the bot restarts mid-event.
- Event start times are stored as absolute UTC instants; `events.timezone`
  (or a per-event `timezone` option) only affects how the entered
  wall-clock time is interpreted and displayed.
- The temporary channel is a plain managed voice channel; if voice
  tracking is enabled, time spent in it is tracked like any other channel.
- Only administrators can create, cancel, or start events, from the Web UI. A configurable creator role is a possible future
  enhancement.
- **Recurring events** (weekly / every 2 weeks / monthly, same wall-clock
  time) are a _series_ of ordinary event rows sharing a `seriesId`. Future
  occurrences are not pre-created: when an occurrence ends, the scan spawns
  the next one with a fresh announcement and temporary channel. The cadence
  is anchored to the first occurrence's date and time in its timezone, so it
  survives DST changes and monthly series on the 29th–31st return to their
  day after a short month. Occurrences missed while the bot was offline are
  skipped, not back-filled. Cancelling one occurrence skips just that date;
  cancelling the series stops it. Turn the whole thing off with
  `events.recurrence_enabled`. Anything fancier than a fixed cadence (RRULE
  patterns, "2nd Tuesday", holiday exceptions) is not supported.
- **Event groups** (#1188): an event can carry a set of groups (teams, squads, breakout rooms, raid parties), set up in
  the Groups section of the event form. There is no master switch: the section is off for every event unless the
  organiser ticks "Split into groups", and a plain event stores and behaves exactly as before. The setup is
  stored with the event (each group has a name, a kind of team, open or leads (the hidden Captains lobby), an optional size of 1 to 99, an optional
  tag of up to 8 characters and an optional colour marker) and a recurring series copies it to the next occurrence
  without members. An event can also set its own **channel creation time**; empty uses `events.create_lead_minutes`, and
  a set value moves when the event's channel is created, and the same time applies to the group channels. At that time
  each group also gets a voice channel next to the event's channel (its size is the user limit, the host gets View,
  Connect and Move Members on every event channel), and they are removed together with the event's channel.
  `events.groups.default_count` and `events.groups.max_count` only shape the form and cap the number of groups.
  The wording of an event's groups is a dropdown on the event form (Team, Squad, Room or Party for groups; Leader or
  Captain for leaders) with **Custom** for any other word. The first option is the server default, set with
  `events.groups.group_label` and `events.groups.leader_label`; choosing a group preset on the form sets the dropdown to the preset's own word (with scripts),
  and an event already saved keeps the word it has.
- **Discord scheduled events** (#1034, #1175): every KoolBot event is also created as a native guild scheduled event, and
  that is the only RSVP: members press **Interested** on Discord's own event card, and Discord notifies them when it
  starts. New events are announced with a plain message containing the event link (Discord renders it as an event card);
  KoolBot has no Going / Maybe / Can't buttons and sends no start-time ping. The native event is an _external_ event
  whose location is `events.native.location` until the event's main voice room is created (`events.create_lead_minutes` before the start). Then, with
  `events.native.link_room` on, the native event is switched to a voice event in that room, so the card links to it. With event groups the
  MAIN room is linked too, never a group room. **Risk, untested:** for a grouped event everyone moves to the team rooms, so the main room can empty while the
  teams are still playing, and Discord may then mark the linked card finished early. KoolBot cannot undo that (it ignores a Completed native event).
  `events.native.link_room` is the rollback switch. Turning the switch off stops new links and puts an existing link back to the text only while the
  Discord event is still Scheduled and before its start time; once the start has passed the link stays (and a link still Scheduled then is still
  started), so it is not a rollback for a running event.
  The bot starts a linked event (status Active) when its start time is reached, retrying each scan; this also holds for an existing link after the
  switch is turned off. Discord may complete a linked event on its own when its room empties for a while; the card then stays finished, and KoolBot
  ignores a Completed native event as it does for any finished one. If the room never gets created, or Discord refuses the switch, the text stays (a
  refusal is logged and retried on the next scan). A native event that an admin switched to another channel by hand is put back (to the room, or to
  the text when there is no room). After the event ends nothing more is done: a finished Discord event drops off.
  KoolBot is the source of truth: edits to the title, description, start or duration are pushed to Discord, cancelling
  an event cancels the native one, and a finished event completes it. Recurring events stay KoolBot's own: the bot
  creates each occurrence and mirrors it as its own one-off native event. The bot needs **Create Events** (or **Manage
  Events**); without it events are not mirrored, the announcement has no event card, and one warning is logged. The link
  is stored on the event, so a restart never duplicates it, and at most five new native events are created per scan. A
  native event deleted by hand is not recreated, and one switched to a voice or stage event by hand is put back to an
  external event. A create that times out is not repeated for five minutes; the bot looks for the late event first and
  adopts it. The former "mirror to Discord events" toggle is gone (native is the only mode); a stored value is ignored and
  removed by the startup cleanup of unknown settings. Announcements posted before this change keep their old RSVP buttons
  until the event ends; their stored RSVPs stay in the database (and in member export and erasure) and are not migrated.
  A discarded duplicate occurrence (a recurrence race) that already has a
  native event is closed before its row is deleted. If the close cannot be
  confirmed (permission missing, Discord error), the row
  is kept as a hidden-from-the-series cleanup record and removed once the
  native event has been closed, which happens on a later scan; while Events
  are off it waits for them to be turned back on.
  An existing Discord event can be adopted as a KoolBot event from the Web UI (**Server Scan** → **Adopt these as KoolBot
  events**, `/admin/adopt/events`); see [WEBUI.md](WEBUI.md). An adopted event stays the member's: the sync only reads
  it and never edits, cancels or deletes it. Not yet covered: cover images, and mapping recurrence to a native
  recurrence rule.

---

## 🔎 LFG (Looking for Group)

Ad-hoc **"looking for group"** posts — the immediate counterpart to
scheduled [Events](#-events). A member runs **`/lfg`** to say what they
want to play _right now_, KoolBot posts an embed with a live roster and
**Join / Leave / Close** buttons, and the post closes itself as soon as
the party fills, the host closes it, or its timer runs out. Member
self-service, so there is no admin page — just the settings below (see
[COMMANDS.md](COMMANDS.md#lfg)).

| Setting                     | Default | Description                                                                       |
| --------------------------- | ------- | --------------------------------------------------------------------------------- |
| `lfg.enabled`               | `false` | Master switch — enables the feature and the `/lfg` command                        |
| `lfg.channel_id`            | `""`    | Channel LFG posts are sent to. Empty posts in whichever channel `/lfg` was run in |
| `lfg.expiry_minutes`        | `60`    | How long a post stays open before it closes itself                                |
| `lfg.default_size`          | `4`     | Party size (host included) used when the member doesn't pass `size:`              |
| `lfg.max_active_per_user`   | `1`     | How many posts one member may have open at a time (`0` = no cap)                  |
| `lfg.voice_channel.enabled` | `true`  | Attach a voice channel to each post and link it from the embed                    |

**Notes:**

- Expiry is decided by a once-a-minute scan over the stored post, so it is
  **restart-safe**: a post opened before a restart still closes on time,
  and its buttons keep working afterwards.
- The attached voice channel is a normal **dynamic voice channel** created
  through the voice-channel manager, which also owns its cleanup — it is
  removed by the usual empty-channel sweep once everyone leaves. Because of
  that, `lfg.voice_channel.enabled` only takes effect while
  `voicechannels.enabled` is on; with voice management off, posts are
  published without a channel rather than leaving one nobody would sweep.
- **A channel is only attached when the host is already in voice**, and the
  host is moved into a newly created one straight away. An empty managed
  channel is deleted by the voice-channel sweep within about five minutes,
  so a channel the host is not in would leave the post pointing at a dead
  link. A host who already owns a dynamic channel gets **that** one linked,
  and only while they are sitting in it.
- Closing a post never deletes its voice channel — members may still be in
  it.
- Party size runs from 2 to 25 so the roster fits in one embed field. Parties asked for outside that range are clamped.
- Post rows are removed an hour after a post's expiry instant at the latest.
  That is enforced by a database TTL index as well as by the sweep, so
  turning the feature off mid-post does not leave roster IDs behind.
- Turning `lfg.enabled` off closes any posts still open (they show as
  "LFG was switched off on this server") rather than abandoning them with
  buttons that no longer do anything. The same tidy-up runs at startup, so a
  bot that boots with the feature already off does not inherit live posts
  from a previous run. While the feature is off, the buttons on any post
  whose message could not be edited refuse politely instead of working.

---

## ⏰ Reminders

Personal, one-off reminders members set for themselves with
**`/remind`** (see [COMMANDS.md](COMMANDS.md#remind)). Member
self-service, not admin configuration — there is nothing to wire up
beyond the on/off switch and the per-member cap.

| Setting                 | Default | Description                                                   |
| ----------------------- | ------- | ------------------------------------------------------------- |
| `reminders.enabled`     | `false` | Master switch — enables the feature and the `/remind` command |
| `reminders.max_pending` | `10`    | How many undelivered reminders one member may hold at a time  |

**Notes:**

- Delivery is a **DM**. That does not conflict with the opt-in DM posture
  used by the digest and Rewind nudges: those are pushes nobody asked
  for, whereas a reminder is the member's own explicit request. Reminders
  are therefore **not** gated on `/me/notifications`.
- If a member's DMs are closed, the reminder is posted in the channel it
  was set in, mentioning them. Reminder text can never ping anyone else.
- Due reminders are delivered by a **once-a-minute scan**, so delivery is
  restart-safe and accurate to the minute. Each reminder is claimed before
  it is sent, so it can never be delivered twice.
- A `date:`/`time:` reminder is read in the member's own timezone from
  `/me/timezone`, falling back to the host/server timezone. Reminders can
  be set at most a year ahead.
- Delivered reminders are pruned automatically a week after they fire, so
  the collection needs no retention setting or cleanup job.

---

### Cron schedule format

```text
* * * * *
│ │ │ │ │
│ │ │ │ └─── Day of week (0-7, Sun-Sat)
│ │ │ └───── Month (1-12)
│ │ └─────── Day of month (1-31)
│ └───────── Hour (0-23)
└─────────── Minute (0-59)
```

**Examples:**

- `0 16 * * 5` — Every Friday at 4 PM
- `0 0 * * 1` — Every Monday at midnight
- `0 12 * * *` — Every day at noon
- `*/30 * * * *` — Every 30 minutes

---

## 🎫 Tickets

Member support tickets (#1004). `/ticket open` creates a private text channel
that only the member and your **staff role** can see; staff claim and close it
from Discord (`/ticket claim`, `/ticket close`) or the **`/admin/tickets`** Web
UI page, which also lists open, claimed and closed tickets and can reopen one.
Closing archives the channel (renamed `closed-…`, locked) — it is never
deleted. See [COMMANDS.md](COMMANDS.md#ticket).

| Setting                         | Default | Description                                                                                                              |
| ------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| `tickets.enabled`               | `false` | Master switch — enables `/ticket` and the `/admin/tickets` page                                                          |
| `tickets.staff_role_id`         | `""`    | Role that sees every ticket and may claim, close and reopen. **Required**: opening a ticket is refused while it is empty |
| `tickets.category_id`           | `""`    | Category new ticket channels are created under. Empty creates them at the top level                                      |
| `tickets.transcript_on_close`   | `true`  | Post a plain-text message log into the channel when a ticket closes                                                      |
| `tickets.max_open_per_member`   | `1`     | How many tickets one member may have open or claimed at a time (`0` = no cap). Closed tickets do not count               |
| `tickets.open_cooldown_seconds` | `300`   | Minimum seconds between one member opening tickets (`0` = no cooldown). Resets when the bot restarts                     |

**Notes:**

- A member at `tickets.max_open_per_member` must have a ticket closed before opening another, and
  `tickets.open_cooldown_seconds` is counted from their last successful `/ticket open`.
- Changing `tickets.staff_role_id` applies to **new** tickets only. Existing ticket channels keep the previous role's
  access until you delete them or edit their permissions by hand.
- The bot needs **Manage Channels** and **Manage Roles** to create channels and
  set their private permissions.
- Tickets are a support record: they are not part of a member's self-service
  data export or reset (the same stance as the moderation log), and a transcript
  lives only in the ticket channel on your own server.

---

## 🔒 Privacy & Data Export

A member self-service **"my data" download**. When enabled, `/me/privacy`
shows what KoolBot stores about the signed-in member and offers it as a
single JSON file — and, behind its own gate, a **"Reset my data"** action.
Web UI only — there is no slash command for either.

| Setting                            | Default | Description                                                                       |
| ---------------------------------- | ------- | --------------------------------------------------------------------------------- |
| `privacy.enabled`                  | `false` | Master switch — enables the `/me/privacy` page and its download                   |
| `privacy.export.max_items`         | `5000`  | Ceiling on rows (and append-only array entries) per collection in one export      |
| `privacy.delete.enabled`           | `false` | Enables the self-service "Reset my data" action (also needs `privacy.enabled`)    |
| `privacy.delete.cooldown_hours`    | `168`   | Per-member wait after a reset starts before another is allowed (`0` = off)        |
| `privacy.tracking_opt_out.enabled` | `false` | Offers members a tracking opt-out on `/me/privacy` (also needs `privacy.enabled`) |

**Notes:**

- **When `privacy.enabled` is off** the Privacy section is hidden from `/me`
  (nav entry and Overview card) and `/me/privacy` and `/me/privacy/export`
  return 404. It returns on the next request after the setting is saved.
- **What's in it** is an explicit allowlist in `src/services/user-data-registry.ts`:
  voice history, message/reaction activity, poll participation, achievements,
  birthday, timezone and notification opt-ins, voice presets, Rewind
  snapshots, digest state, reminders, event RSVPs, leaderboard role
  membership, quotes and channel invites.
- **What's not** is just as deliberate: moderation records, the Discord and
  Web UI audit logs, and session rows are never included. A warned member
  cannot read their own moderation history — or find out which moderator
  acted — out of this endpoint. Ask a moderator instead.
- Rows shared with other members (poll turnout, event RSVPs, leaderboard
  role rosters) are cut down to the member's own slice, so an export can
  never become a roster of everyone else.
- A build-time drift check fails if a model carrying a Discord user id is
  not classified in the registry, so a new per-user collection has to be
  triaged before it ships.
- Long histories are capped at `privacy.export.max_items` **per collection**;
  the file names anything it clipped under `truncated`, and reports the true
  stored count alongside the trimmed array.
- The download is rate-limited (3 per minute per client) and records a
  `user.privacy.export` row in the Web UI audit log naming which collections
  were served.
- **Reset (`privacy.delete.enabled`)** runs the per-user purge coordinator
  (`UserDataDeletionService`) and signs the member out. On its own it is a
  **reset, not a deletion**: the activity trackers start writing again on the
  member's next message, reaction or voice join — unless the member has opted
  out of tracking (below), in which case the page describes it as a deletion. Moderation records and audit logs
  are kept, other members' voice rows may still name the member as
  co-present, and timezone/notification preferences return to defaults
  (DMs fail closed to off).
- The reset needs the member to type `RESET`, has its own rate-limit bucket
  (5 per 15 minutes per client), and a **persisted** per-member cooldown read
  back from the Web UI audit log — so it survives restarts and is not shared
  across a NAT. The cooldown starts when a reset begins (its intent row), so a
  crash or a lost completion row cannot dodge it; only a _recorded_ failure
  lifts it, so a partial reset can be retried straight away (every purge step
  is idempotent). A second request from the same member while a reset is
  running is refused. Keep
  `privacy.delete.cooldown_hours` below `core.web_audit.retention_days`, or
  the cleanup job will prune the row the cooldown reads.
- Every reset writes a `user.privacy.delete` **intent** row before any data
  is touched (if that row cannot be written, the reset is refused) and a
  **completed** row afterwards carrying the coordinator's per-step report.
  Refusals (feature off, wrong confirmation, cooldown) are audited too.
- ⚠️ Resetting clears achievements, so marquee accolades become re-earnable —
  and re-earning one `@`-mentions the member in `celebrations.channel_id`
  again. The cooldown bounds how often that can happen.
- **Tracking opt-out (`privacy.tracking_opt_out.enabled`)** lets a member stop
  the message, reaction, poll-participation and voice trackers recording
  anything about them. They are also no longer added to other members' voice
  co-presence (`otherUsers`, companions); mentions already stored in other
  members' rows are kept, as with a reset. The opt-out is one row in the
  `tracking-opt-out` collection, loaded into memory at startup, so the check
  on each tracker's write path is a single in-memory lookup, not a query.
- Opting out waits for any tracker write already in flight for the member
  and evicts a live voice session, so nothing more is written about them
  once the opt-out completes — a reset straight afterwards stays a deletion.
  If that wait times out, the member is told to wait before resetting.
- Opt-out, opt-in and a reset for the same member never overlap. A reset
  pauses tracking for the member for its whole run and first waits out
  in-flight writes; if one is still pending, the purge is reported incomplete
  and the member is told to retry. Opting back in likewise refuses (and says
  so) until work left over from the opt-out has settled.
- The opt-out **stops accumulation only**. Existing data still shows on
  leaderboards, digests, `/voicestats` and Rewind until the member resets it.
  Opt-out plus reset is the deletion. Opting back in deletes the row, starts
  tracking from that moment and restores nothing. A voice channel the member
  is already in when they opt back in is not counted; voice time resumes from
  the next channel they join.
- The opt-out row is the one thing a reset **keeps** — it is what stops the
  trackers starting again — so it is itself a small piece of personal data
  the reset cannot remove. The page says so; opting back in removes it. It is
  included in the member's export.
- The setting only gates the _offer_. Turning it off stops new opt-outs, but
  opt-outs already on file are still honoured and members can always opt back
  in. If the opt-outs cannot be loaded at startup, the trackers fail closed
  (record nothing for anyone) and retry the load every 30 seconds.

---

## 🚨 Moderation

A lightweight, queryable **moderation log**. Records the actions moderators
take with `/warn`, `/timeout` and `/ban`, and mirrors native kick / ban /
unban / timeout actions from the guild audit log into one place, so moderators
can answer "has this person been warned before / what's their history?"
without scrolling Discord's native audit log (which only retains ~45 days and
has no per-user warn concept).

Query per-member history in Discord with **`/modlog`**, or browse
server-wide history on the **`/admin/moderation`** page. `/warn`, `/timeout`
and `/modlog` are shown to members with the **Moderate Members** permission and
`/ban` to **Ban Members** (administrators have both). As with `/config`, the
Web UI's **Permissions** page only narrows who may run these once Discord has
admitted the interaction — reaching a role without those permissions needs a
command override in **Server Settings → Integrations → KoolBot**. See
[COMMANDS.md](COMMANDS.md#-moderation-commands).

| Setting                                | Default     | Description                                                                                                                                                                                                        |
| -------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `moderation.enabled`                   | `false`     | Master switch — enables the `/warn`, `/timeout`, `/ban` and `/modlog` commands, mirroring of native kick/ban/timeout actions from the guild audit log, and the `/admin/moderation` page                            |
| `moderation.retention_days`            | `365`       | Days to keep moderation-log rows before the daily cleanup prunes them. Set to `0` to keep history forever                                                                                                          |
| `core.moderation.enabled`              | `false`     | Post an embed to the moderation log channel each time an action is recorded, with the member's earlier actions attached                                                                                            |
| `core.moderation.channel_id`           | `""`        | Text channel that receives those embeds. Nothing is posted while this is empty                                                                                                                                     |
| `moderation.cases.enabled`             | `false`     | Case lifecycle: lets staff open a case against a kick or ban with an optional review date and record the outcome. Requires `moderation.enabled`                                                                    |
| `moderation.cases.review_cron`         | `0 9 * * *` | When the job runs that marks cases whose review date has passed as needing a decision                                                                                                                              |
| `moderation.cases.default_review_days` | `90`        | Review date pre-filled (days from now) when staff open a case                                                                                                                                                      |
| `moderation.cases.retention_days`      | `0`         | Days to keep a resolved case, counted from its last decision. `0` keeps resolved cases forever. Open cases are never pruned, and a resolved case is kept at least as long as `moderation.cases.history_grace_days` |
| `moderation.cases.history_grace_days`  | `365`       | How long after a case resolves its member's log history stays exempt from pruning. `0` protects it for as long as the case exists                                                                                  |
| `core.moderation_review.enabled`       | `false`     | Post one summary to a channel when cases need a decision. Requires `moderation.cases.enabled`                                                                                                                      |
| `core.moderation_review.channel_id`    | `""`        | Text channel that receives that summary. Nothing is posted while this is empty                                                                                                                                     |

Anti-raid protection (#1045) adds these keys. See the anti-raid note below.

| Setting                                 | Default   | Description                                                                                                                                             |
| --------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `moderation.raid.enabled`               | `false`   | Anti-raid protection (join-rate lockdown and new-account gate) and the `/raidmode` command. Requires `moderation.enabled` and the Server Members Intent |
| `moderation.raid.dry_run`               | `true`    | Detect, enter lockdown and alert, but never act on a member; counts what it would have done. Switch off once the thresholds look right                  |
| `moderation.raid.join_threshold`        | `10`      | Lockdown starts when more than this many members join within the window (minimum 2)                                                                     |
| `moderation.raid.window_seconds`        | `30`      | The sliding window the threshold is counted over (5 to 3600)                                                                                            |
| `moderation.raid.lockdown_action`       | `timeout` | `timeout`, `quarantine` or `kick`, applied to each member who joins during lockdown                                                                     |
| `moderation.raid.min_account_age_hours` | `0`       | New-account gate, independent of lockdown: accounts younger than this get the new-account action. `0` turns the gate off                                |
| `moderation.raid.new_account_action`    | `timeout` | `timeout`, `quarantine` or `kick`, applied to a too-young account                                                                                       |
| `moderation.raid.timeout_minutes`       | `60`      | Length of the timeout action (1 minute to 28 days)                                                                                                      |
| `moderation.raid.quarantine_role_id`    | `""`      | Role the quarantine action assigns. It should have no channel access and sit below the bot's role. A role that backs a role group is never assigned     |
| `moderation.raid.lockdown_max_minutes`  | `0`       | End a lockdown automatically after this long. `0` keeps it on until a moderator runs `/raidmode off`                                                    |
| `moderation.raid.alert_channel_id`      | `""`      | Text channel that gets a message when lockdown starts or ends. Nothing is posted while this is empty                                                    |

**Notes:**

- Warnings are KoolBot's own record — Discord has no native warning action,
  so `/warn` is the only place they exist. The warned member is **not** DM'd
  (consistent with the opt-in-only DM posture), and neither is a member who is
  timed out or banned by command.
- **`/timeout` and `/ban`** act through the bot, so the bot's role must sit
  above the target's and hold Moderate Members / Ban Members; when it doesn't,
  the command refuses and records nothing. Each command also re-checks that the
  invoking moderator outranks the target — the rule Discord enforces natively
  but cannot enforce for an action the bot executes on someone's behalf. The
  moderator's name is prefixed onto the reason sent to Discord, so they stay
  visible in the native audit log even though KoolBot is its executor.
  `/timeout` accepts any duration from 1 minute to 28 days, which Discord's own
  member menu (six fixed presets) cannot do.
- Actions the bot itself executed are **not** mirrored a second time from the
  audit log, so a `/ban` produces exactly one row.
- **Context notices** (`core.moderation.*`): with these on, every recorded
  action — a `/warn`, or a kick, ban, lifted ban or timeout made in Discord and copied in
  from the audit log — is announced in the configured channel together with the
  member's earlier actions, e.g. _"Earlier actions: 2 warns, 1 timeout (most
  recent 4 months ago)"_. That is the context Discord cannot give you: its
  audit log keeps ~45 days and filters by the moderator, not the target, so
  this surfaces KoolBot's own history at the moment someone is making a
  decision — without anyone having to remember to run `/modlog`. The count
  excludes the action being announced, and a failure to post never affects
  the recorded row. Requires `moderation.enabled`.
- Mirroring native actions requires the bot to have the **View Audit Log**
  permission and the `GuildModeration` gateway intent (enabled by default in
  the bot). `/warn` works without View Audit Log.
- **Anti-raid** (`moderation.raid.*`, #1045) is off by default and starts as a
  **dry run**: it detects floods and posts its alert, but acts on nobody until
  you set `moderation.raid.dry_run` to off (a lockdown that began as a dry run
  is ended when you do, never carried over into live mode, and is not restored
  after a restart). It only ever acts on members who
  join while it is active (never existing members, never bots), and only when
  the bot is allowed to: the server owner, members at or above the bot's
  highest role, and missing permissions are skipped and counted, never forced.
  The action settings (`lockdown_action`, `new_account_action`,
  `min_account_age_hours`) are captured when a lockdown starts, for a manual start
  the same snapshot the moderator was authorised against, and that lockdown keeps
  running under them: a change applies to the next lockdown only, and `/raidmode
status` shows the action the open lockdown is running. A lockdown restored after
  a restart takes the settings in force at restore time.
  A young account that joins during a lockdown gets the stronger of the lockdown
  action and the new-account action (kick over quarantine over timeout), so the
  account gate is never weaker during a lockdown. Because of that, a moderator
  starting a lockdown with `/raidmode on` needs the permission of the strongest of
  the two actions (the new-account action only counts while the minimum account
  age is above 0). Lockdown starts on the join that pushes the count above the threshold, so the
  joins before it are not acted on. Every kick, timeout and quarantine, and
  every lockdown on and off, is a row in the log (source `raid`). The feature
  stays inactive, and says why in the startup log and in `/raidmode status`,
  when `moderation.enabled` or the Server Members Intent
  (`GUILD_MEMBERS_INTENT=true`) is off. A lockdown survives a restart because
  it is restored from the newest lockdown/clear row in the log; the retention
  cleanup always keeps that one row per server, however old, so a long lockdown
  is never forgotten. Switching anti-raid off (or `moderation.enabled`) ends an
  open lockdown straight away with a log row, and changing dry run, the
  threshold or the window starts the join count afresh, so nothing carries over
  from one configuration to the next.
  A log row the database refuses is retried and, if it still fails, queued in
  memory and written in order when the database is back; `/raidmode status`
  shows how many are waiting. That queue is lost if the bot stops first, and a
  lost lockdown-cleared row makes the next start restore the lockdown (the safe
  direction; `/raidmode off` clears it).
- The log is an append-only history: rows are never edited. There are no
  appeals, expiring warnings, or auto-moderation thresholds — escalation stays
  a human decision. Lifecycle state lives beside the log, in cases (below).
- Retention: a daily cleanup job (03:30 server time) prunes rows older than
  `moderation.retention_days` (default: one year). Set it to `0` if the log
  should never be pruned. The job only runs while `moderation.enabled` is
  on.
- **Cases** (`moderation.cases.*`): a kick or ban can carry a review date.
  Staff open a case against a log row from the **Case** column of the
  `/admin/moderation` page; when the date passes, the daily review job marks
  the case as needing a decision (and posts to `core.moderation_review.*`, if
  set). Staff then choose **Keep out for now** (the member stays out, schedule the next
  review), **Decide later** (new review date), **Keep out for good**, or
  **Let back in**. Every decision is kept in the case's own trail, so
  the next time the member appears the moderator sees _"two warnings →
  timeout → removed → reviewed → allowed back"_ instead of reconstructing it.
  A case records the decision only: KoolBot never lifts a ban for you, so lift
  the ban in Discord yourself after letting them back in. `/modlog` shows each case's state
  under its kick or ban. Cases only open by hand, and nothing closes one
  automatically.
- **Cases and retention:** the daily prune skips every log entry a case
  references and every row belonging to a member with an open case, or whose
  case resolved within `moderation.cases.history_grace_days`, so a review
  never finds its history already deleted. A case opened against an entry on
  day 1 with a review at day 400 therefore still has its entry on day 400,
  even with the default 365-day retention. Resolved cases are pruned on their
  own rule, `moderation.cases.retention_days`.
- **Privacy:** like the log, cases are moderation records and are excluded from
  a member's data export and kept when a member resets their data.

---

## 🎭 Reaction Roles

Self-assignable roles via message reactions. Users react to a message
to get a role and access to a dedicated category. Role CRUD happens on
the Web UI's **Reaction Roles** page.

| Setting                               | Default    | Description                                                                                            |
| ------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| `reactionroles.enabled`               | `false`    | Enable reaction role system                                                                            |
| `reactionroles.message_channel_id`    | `""`       | Channel ID where new reaction-role messages are posted (see the note below on changing it)             |
| `reactionroles.style`                 | `reaction` | Surface style for new role messages: `reaction` (classic emoji), `button`, or `select` (menu)          |
| `reactionroles.group_role_colour`     | `""`       | Colour (`#RRGGBB`) for roles created by the grouped-role generator; empty keeps Discord's default      |
| `reactionroles.max_toggles`           | `10`       | Role adds/removes one member may make per window, across reactions, buttons and menus (`0` = no limit) |
| `reactionroles.toggle_window_seconds` | `30`       | Length of that window in seconds                                                                       |

Roles carrying Administrator, Manage Server, Manage Roles, Manage Channels, Ban, Kick, Timeout,
Manage Webhooks or Mention @everyone are refused when you bind or generate a reaction role, because any member
can pick one up. The Reaction Roles page shows which permission blocked it. The role is also checked live at every
grant, so an older binding to such a role (or a role edited later) stops granting: members get a short refusal
and the bot logs one warning per role. The binding stays listed on the page so you can remove the permissions or unbind it.

**Changing `reactionroles.message_channel_id` is safe for pickers created from now on (#1207).** Each new mapping
remembers the channel its picker was posted in, and every later step uses that channel: startup reconciliation,
deleting a mapping or a group (the original picker is removed from its own channel), archiving, unarchiving
(which reposts the picker in the channel configured at that time and remembers it), adding a mapping to an existing
picker, topping up a generated group, and the channel-deleted handler (deleting a channel archives only the
mappings whose picker lived in it). The setting only decides where the **next** picker is posted. Reacting needs no
channel lookup at all: the handlers find the mapping from the message the member reacted on.

Mappings created before this change (#1113, #1201) have no remembered channel and keep working as before: they
are looked up in the configured channel, with no migration. For those **older** pickers, changing the setting is
still not supported. Startup reconciliation keeps a guild's older mappings, and logs a warning, only while **none** of
its older pickers can be found in the configured channel; as soon as one resolves there, the older mappings whose
picker is not found are archived. Pickers that remember their channel do not count towards that check. Delete the
older pickers and mappings **before** switching channels, or switch back before cleaning up. The Reaction Roles page
shows a warning only while older mappings are active. Deleting a group or mapping, or deleting the channel, after
the setting was changed also still misses an older picker that sits in the previous channel.

### How it works

1. Create a reaction role on the Web UI's Reaction Roles page (specify a
   name and emoji).
2. The bot creates:
   - A Discord role with the specified name
   - A category visible only to role members
   - A text channel inside the category
   - A self-assign message in `reactionroles.message_channel_id`, using
     the surface configured by `reactionroles.style`
3. Users pick the role from the message:
   - `reaction`: react with the emoji to get the role; remove the reaction
     to lose it.
   - `button`: click the button to toggle the role; an ephemeral "✅ You
     now have @Role" reply confirms each click. No reaction intents or
     partials required.
   - `select`: pick the role from the menu to add it, or deselect to
     remove it, with an ephemeral confirmation.
4. `reactionroles.style` only affects **newly created** messages. Existing
   messages keep whichever style they were created with, so switching the
   setting never breaks live role pickers.
5. The Web UI lets you **Archive** (disable the message but keep the role
   and channels), **Unarchive** (re-enable, preserving the original
   style), or **Delete** (remove everything).

### Use cases

- Interest groups (Gaming, Movies, Music)
- Event participation (tournament sign-ups)
- Opt-in announcements (news, updates)
- Activity organization (separate channels per game/activity)

### Best practices

- Use a dedicated channel for reaction-role messages (e.g. `#get-roles`)
- Pin the reaction messages for easy access
- Choose clear, recognizable emojis
- Archive seasonal roles instead of deleting them

---

## 🏅 Leaderboard Role Rewards

Auto-assign Discord roles based on each user's position on the
voice-channel leaderboard. A cron job recalculates assignments on a
schedule; users who fall out of a tier lose the role automatically.

| Setting                                     | Default     | Description                                                        |
| ------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| `leaderboard_roles.enabled`                 | `false`     | Enable/disable auto-assignment                                     |
| `leaderboard_roles.period`                  | `alltime`   | Leaderboard period: `week`, `month`, or `alltime`                  |
| `leaderboard_roles.update_cron`             | `0 0 * * 1` | Cron schedule for recalculation (default: Mondays 00:00)           |
| `leaderboard_roles.tiers`                   | `""`        | Comma-separated `topN:roleId` pairs (e.g. `1:111,3:222,10:333`)    |
| `leaderboard_roles.announcement_channel_id` | `""`        | Optional channel ID for role-change announcements (empty disables) |

### Tier configuration

Tiers are admin-defined — there is no built-in "top 1 / top 3 / top 10".
You pick any positions you want to reward and which role each one
grants. The format is a comma-separated list of `topN:roleId` pairs:

```text
leaderboard_roles.tiers = "1:111111111111111111,3:222222222222222222,10:333333333333333333"
```

A user at rank #1 receives all three roles; rank #2 or #3 receives the
latter two; rank #4–#10 receives only the third. Each tier is
independent.

Invalid entries (non-numeric `topN`, non-snowflake role ID, malformed
syntax) are logged and skipped — they don't stop the rest of the
configuration from applying.

**Notes:**

- The bot must have **Manage Roles** permission and its highest role
  must sit above the reward roles in the hierarchy.
- Role assignments are tracked in MongoDB so the bot can revoke a role
  from a user even after a restart, without requiring the privileged
  `GuildMembers` intent.
- The announcement embed only posts when there's at least one add or
  remove in a run.

---

## 🧹 Voice Channel Cleanup

Automatic cleanup of old tracking data with data aggregation.

| Setting                                                    | Default       | Description                                                                                     |
| ---------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------- |
| `voicetracking.cleanup.enabled`                            | `false`       | Enable automatic data cleanup                                                                   |
| `voicetracking.cleanup.schedule`                           | `"0 0 * * *"` | Cron schedule (default: daily at midnight)                                                      |
| `voicetracking.cleanup.retention.detailed_sessions_days`   | `400`         | Days to keep detailed session data (full Rewind year + buffer). `0` keeps every session forever |
| `voicetracking.cleanup.retention.monthly_summaries_months` | `6`           | Months to keep monthly summaries. `0` keeps them forever                                        |
| `voicetracking.cleanup.retention.yearly_summaries_years`   | `1`           | Years to keep yearly summaries. `0` keeps them forever                                          |

**How it works:**

1. Old detailed sessions are removed after the retention period. With
   `detailed_sessions_days` set to `0` the pruning step is skipped entirely
   (see [Retention values](#retention-values))
2. Data is aggregated into monthly / yearly summaries before deletion
3. Statistics are preserved even after detailed data is removed
4. Manual cleanup runs from the Web UI's **Database** page (replaces
   the old `/dbtrunk run`)

⚠️ **Important for Rewind (year-in-review):**

Rewind is built live from the **detailed** voice sessions that this job
prunes. To render a full year-in-review, keep
`detailed_sessions_days` at or above a full year — **366 days** (the
default of `400` leaves a buffer). Below that threshold, recaps that
reach further back than the retention window are incomplete. The WebUI
shows a soft, non-blocking warning when this (or
`messagetracking.cleanup.retention.detailed_days`) is set below 366
days. Lower it only if you don't need a full year-in-review.

⚠️ **Important for consecutive-days accolades:**

The cleanup job deletes session history older than
`detailed_sessions_days`. This affects consecutive-day streak
calculations:

- **Default retention (400 days):** comfortably supports the streaks and
  the full Rewind year
- **Formula:** retention ≥ longest streak × 2

---

## 💬 Message Tracking

Track text-message activity the same way voice activity is tracked: a
`messageCreate` listener writes per-user, per-channel counts (plus a thin,
bounded log of message timestamps) into a dedicated collection. Rewind uses
the retained message detail for its text-activity breakdown.

| Setting                                           | Default       | Description                                                                                                     |
| ------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------- |
| `messagetracking.enabled`                         | `false`       | Master switch — turning this off stops the listener entirely                                                    |
| `messagetracking.excluded_channels`               | `""`          | Channel IDs to skip (comma-separated; mirrors `voicetracking.excluded_channels`)                                |
| `messagetracking.cleanup.enabled`                 | `false`       | Master switch for the per-message detail cleanup job                                                            |
| `messagetracking.cleanup.schedule`                | `"0 3 * * *"` | Cron schedule (default: daily at 03:00)                                                                         |
| `messagetracking.cleanup.retention.detailed_days` | `400`         | Drop per-message detail older than N days; `0` disables age-based pruning                                       |

**What's tracked:**

- Bot messages and DMs are ignored; only guild messages count.
- Messages in excluded channels are skipped.
- Each message increments a per-`(user, guild, channel)` counter, bumps
  the user's all-time `totalCount`, and updates `lastMessageAt`.
- A lightweight `{ sentAt, channelId }` entry is appended so per-day /
  per-week / per-year aggregates can be derived later without scanning
  Discord history.
- Each member's detail is capped at the latest 100,000 recorded messages,
  even when cleanup is disabled or retention is `0`. Older entries are
  discarded on the next write, including for previously oversized arrays.
  Rewind text activity and available years may therefore be incomplete,
  even when the age-based retention window covers the whole year.

**What cleanup prunes:**

The cleanup job only trims the per-message detail (`recentMessages`)
beyond the retention window. The all-time per-channel totals and
`totalCount` are **never** pruned — they're cheap to keep and feed
all-time leaderboards.

---

## 📛 Name History

Remember the usernames, global display names and server nicknames members have
used, so `/aka @user` can answer "what did they used to go by?". History only
starts from when `namehistory.enabled` was turned on — nothing is back-filled.

| Setting                      | Default | Description                                                                                                           |
| ---------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `aka.enabled`                | `false` | Enable the `/aka` command                                                                                             |
| `namehistory.enabled`        | `false` | Record names as the bot sees them. Works even while `/aka` is off, so history can build up first                      |
| `namehistory.retention_days` | `365`   | Days to keep a name that has not been seen again before the daily cleanup prunes it. Set to `0` to keep names forever |

**How names are captured:**

- Username and display-name changes arrive via Discord's `userUpdate` event
  (no privileged intent; only fires for users the bot has cached).
- The bot also snapshots a member whenever it already sees them — a message,
  a reaction, a voice join, or a `/aka` lookup. Unchanged members are
  throttled in memory, so this is not a database write per event.
- **Server nicknames** need the privileged `GuildMembers` intent. Enable
  **Server Members Intent** in the Discord developer portal, then set
  `GUILD_MEMBERS_INTENT=true` in `.env`. Without it the bot logs a startup
  warning, nicknames are recorded only when the bot happens to see the member
  (they're still captured on messages and voice joins), and `/aka` says so.

**Privacy:** members who opted out of tracking are never recorded. The
history is included in `/me/privacy` data export, and removed by a data reset.

---

## 😀 Reaction Tracking

Track how many reactions each user **gives** (adds to other people's
messages) and **receives** (others add to theirs) via a
`messageReactionAdd` listener. Like message tracking, this is the
**data-capture foundation only** — nothing is surfaced on Rewind or the
Web UI yet (that lives in a follow-up). No slash command is introduced.

| Setting                              | Default | Description                                                                        |
| ------------------------------------ | ------- | ---------------------------------------------------------------------------------- |
| `reactiontracking.enabled`           | `false` | Master switch — turning this off stops the listener entirely                       |
| `reactiontracking.excluded_channels` | `""`    | Channel IDs to skip (comma-separated; mirrors `messagetracking.excluded_channels`) |

**What's tracked:**

- Reactions from bots and on DM messages are ignored; only guild
  reactions count. Reactions in excluded channels are skipped.
- The reactor's `totalGiven` counter is bumped; the message author's
  `totalReceived` counter is bumped (skipped when the author is a bot or
  the reactor themselves, to avoid self-inflation).
- Counts are stored as a lifetime total plus per-year buckets keyed by
  `"YYYY"`, so a future Rewind can read a single year's count in one
  lookup. **No per-reaction detail is retained**, so reactions stay cheap
  even at high volume and **no cleanup job is needed**.

---

## 🔒 Rate Limiting

Protect your bot from command spam with global rate limiting.

| Setting                    | Default | Description                                                                                  |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `ratelimit.enabled`        | `false` | Enable global rate limiting for all commands                                                 |
| `ratelimit.max_commands`   | `5`     | Maximum number of commands allowed per time window                                           |
| `ratelimit.window_seconds` | `10`    | Time window in seconds for rate limit tracking                                               |
| `ratelimit.bypass_admin`   | `true`  | Allow administrators to bypass rate limits                                                   |
| `ratelimit.max_components` | `15`    | Maximum button, select-menu and modal interactions per window (same window and admin bypass) |

Rate limiting uses a sliding window. When a user exceeds the limit, they
receive an ephemeral message like:

```text
⏱️ You're using commands too quickly! Please wait 7 seconds before trying again.
```

Button, select-menu and modal interactions do not run through commands, so they are counted
separately against `ratelimit.max_components` in the same window (and respect the admin bypass).

---

## 🔐 Permissions & Access Control

Per-command role gating. Manage permissions on the Web UI's
**Permissions** page (replaces the old `/permissions set/add/remove/clear/list/view`).

### Key concepts

- **Multi-role support** — Commands can be assigned to multiple roles
- **OR logic** — Users need ANY of the assigned roles to execute a command
- **Admin bypass** — Administrators always have access to all commands
- **Default open** — Commands without permissions are accessible to everyone
- **Cached** — Permissions are cached in memory for performance

### How it works

1. **No permissions set** → Everyone can use the command (except
   admin-only commands like `/config`).
2. **Permissions set** → Only users with the specified roles can use it.
3. **Admins** → Always bypass permission checks.

### Default behavior

These commands are **admin-only** by default:

- `/config` — opens the Web UI

`/config` is registered with Discord's `setDefaultMemberPermissions(Administrator)`,
so Discord hides it from non-admins, and the handler re-checks the
invoker's live Administrator permission at run time. Overriding the
command's permissions in Discord therefore does **not** grant `/config`
to other roles: non-admins who reach it are pointed to `/me`, and an
admin web session is revalidated against the live Administrator bit on
every request. Members use `/me`, which is open to everyone; the Web
UI's Permissions page can narrow `/me` per role.

All other commands default to accessible by everyone unless you add
permissions.

---

## ⚙ Configuration Management

### Editing settings

All DB-backed settings are edited on the Web UI's **Settings** page.
The Settings page groups settings by feature, coerces inputs to the
declared primitive type (boolean / number / string), and shows inline
help. Every write path (single save, section save, YAML import, wizard)
enforces these checks and refuses a bad value with a field-level error
rather than clamping it:

- Number fields are bounded whole numbers: every one has a minimum and a
  maximum, shown on the field and enforced again on the server. A blank,
  a word (`TEN`), a decimal or `1e3`, or a value outside the range is refused
  with a message such as "must be at most 25", never clamped and never
  stored as something else. The box only takes digits in the browser. The
  ranges are declared as `min` and `max` in `src/services/config-schema.ts`;
  a test fails if a number key has no `max`, or a default outside its range.
  Retention keys (see [Retention values](#retention-values)) run from `0`
  (keep forever) up to 36500 days, which is a hundred years and only exists
  to catch a mistyped value. A stored value that is already above a new
  maximum blocks the save of its section until you fix it.
- Picker keys check their value set: `events.timezone` must be a timezone the
  server knows (or empty for the server's), `reactionroles.group_role_colour`
  must be `#RRGGBB` (or empty for Discord's default), and
  `voicechannels.channel.prefix`, `voicechannels.channel.suffix` and
  `events.channel_prefix` are free text (#1435: they are not emoji-only, so
  `Looking for group:` or `'s last resort` are fine) of at most 32 characters, with no control characters and no custom server emoji.
  32 is what lets the longest prefix, a 32-character display name and the longest suffix (32 + 1 + 32 + 32 = 97) still fit Discord's
  100-character channel name. A value that is already stored keeps saving
  unchanged even if it fails the check, so it never blocks the rest of its
  section; a YAML import is checked strictly.
- Cron keys must parse as a valid cron expression.
- Keys with a fixed set of choices (`leaderboard_roles.period`,
  `reactionroles.style`) only accept one of those values.
- Text values are length-capped.
- The ids of messages the bot posted itself (`quotes.header_message_id`,
  `notices.header_message_id`, `rules.message_id`) are shown read-only with a
  link to the message. They are not part of a YAML export, and a form, import
  or adoption plan cannot set or reset them.

### Retention values

Every `*retention*` key is a window in days, weeks, months or years, and
they all read `0` the same way: **keep forever** — the cleanup job for
that data skips its pruning step instead of running with a cutoff at
"now". This holds for the voice-session and message-detail windows
(`voicetracking.cleanup.retention.*`,
`messagetracking.cleanup.retention.detailed_days`) as well as the audit,
moderation and poll windows. Message detail is still subject to the
100,000-entry write-time cap described above. Negative values are refused at save time,
and a cleared field is refused rather than stored as `0`, because the
opposite reading — a `0` window that cuts off at now — would delete the
entire history on the next cleanup tick.

The one exception is `monitoring.metrics_retention_days`, which is
enforced by a MongoDB TTL index rather than a cleanup job and therefore
needs a finite window: it must be at least `1`.

### Environment fallback and legacy keys

`ConfigService` reads a feature setting from MongoDB first. Only when no
row exists does it fall back to an environment variable named exactly like
the dot-notation key (a backward-compatibility path; the Web UI never
writes to it). Anything missing at startup is created with its default
from `config-schema.ts`. `.env` is otherwise only for the bootstrap
variables in [Environment Variables](#-environment-variables).

Older installs may still carry flat environment variables. At startup the
migrator copies each one into its matching key when that key has no stored
value yet (`npm run migrate-config` does the same on demand); after
that, edit the setting in the Web UI:

| Legacy variable                 | Setting                                |
| ------------------------------- | -------------------------------------- |
| `ENABLE_VC_MANAGEMENT`          | `voicechannels.enabled`                |
| `LOBBY_CHANNEL_NAME`            | `voicechannels.lobby.name`             |
| `LOBBY_CHANNEL_NAME_OFFLINE`    | `voicechannels.lobby.offlinename`      |
| `VC_CHANNEL_PREFIX`             | `voicechannels.channel.prefix`         |
| `VC_SUFFIX`                     | `voicechannels.channel.suffix`         |
| `ENABLE_VC_TRACKING`            | `voicetracking.enabled`                |
| `ENABLE_SEEN`                   | `voicetracking.seen.enabled`           |
| `EXCLUDED_VC_CHANNELS`          | `voicetracking.excluded_channels`      |
| `ENABLE_VC_WEEKLY_ANNOUNCEMENT` | `voicetracking.announcements.enabled`  |
| `VC_ANNOUNCEMENT_SCHEDULE`      | `voicetracking.announcements.schedule` |
| `ENABLE_PING`                   | `ping.enabled`                         |
| `ENABLE_QUOTES`                 | `quotes.enabled`                       |
| `QUOTE_DELETE_ROLES`            | `quotes.delete_roles`                  |
| `QUOTE_MAX_LENGTH`              | `quotes.max_length`                    |
| `QUOTE_COOLDOWN`                | `quotes.cooldown`                      |

Renamed keys keep a one-way fallback so existing stored values survive an
upgrade: the old `gamification` keys are migrated to `achievements.*`, the
older name-based voice-stats announcement channel and voice category settings
are resolved to IDs and stored as `voicetracking.announcements.channel_id` and
`voicechannels.category_id`, and `rewind.nudge.enabled` falls back to the old
`rewind.enabled` value (see [Rewind](#-rewind-year-in-review)).

### YAML export / import

- **Export** — Settings page → click **Export** → download YAML. Covers
  DB-backed settings only; bootstrap env vars are excluded.
- **Import** — Settings page → click **Import** → upload YAML → review
  the diff → apply. Imports are **per-key**: any row targeting a
  protected key (`DISCORD_TOKEN`, `WEBUI_SESSION_SECRET`, any other
  `.env` value) is flagged `rejected: protected key`, and the remaining
  rows still apply. The result page surfaces per-key outcomes plus a
  top-level `ok` / `partial` / `failed` summary, so a mixed YAML
  produces a partial import rather than an all-or-nothing failure.

### Reset to default

For any setting, click **Reset to default** on the Settings page.

### Reset all settings to defaults

The **Danger zone** at the bottom of the Settings page wipes the live
config back to the built-in defaults from `src/services/config-schema.ts`
in one action — the equivalent of clicking **Reset to default** on every
row at once, without touching MongoDB by hand.

- **Scope** — every key in the schema is rewritten to its default value,
  and any **orphan** keys left in the DB by removed features (keys no
  longer present in the schema) are deleted.
- **Two-step confirm** — a browser prompt guards the click, and you must
  additionally type the **guild name** (or guild id, if the name can't be
  fetched) into the confirmation field before the reset commits.
- **Not touched** — bootstrap / environment variables (`DISCORD_TOKEN`,
  `MONGODB_URI`, every `WEBUI_*`, and the rest of the `.env` values) are
  never affected; they don't live in the `configs` collection.
- **After resetting** — the flash banner reports how many keys were
  updated (and how many orphans removed). Because command enablement may
  have changed, click **Reload commands to Discord** afterwards.
- **Audit** — the reset records a single `WebAuditLog` entry with
  `action: "settings.reset-defaults"` and the count of keys touched.

### Value types

The Web UI form controls map to the underlying schema types:

- **Booleans** — checkbox
- **Numbers** — number input; the form coerces strings to numbers but
  does not enforce per-setting min/max (see [Editing settings](#editing-settings)
  above)
- **Strings** — text input
- **Comma-separated lists** — text input; you handle the commas

### Best practices

1. Always **Reload commands to Discord** after enabling/disabling commands.
2. Export regularly for backups.
3. Test changes in a development setup first when in doubt.
4. Document custom settings for your team if multiple people admin the bot.

---

## 📖 Quick Settings Reference

### Commonly used settings (DB-backed)

This is a selected subset — the authoritative list of every key (with
defaults and metadata) lives in `src/services/config-schema.ts`. Notable
keys that may be missing from this summary include the
`*.header_message_id` storage slots managed by the bot and the
`leaderboard_roles.*` family (covered in [its own section](#-leaderboard-role-rewards)
above) — those are documented in their own sections rather than in these
bullet lists. `__tests__/config/settings-doc-drift.test.ts` checks the
whole of this file against the schema in both directions, so a key that
is documented but no longer exists — or exists but is nowhere in this
file — fails CI.

#### Page reload after save (`reloadOnSave` metadata)

A setting the rest of its feature page renders from (beyond `*.enabled`, which
always reloads) sets `reloadOnSave: true` in its `SettingMetadata` in
`src/services/config-schema.ts`. Saving it from the feature page's card then
reloads the page instead of only flashing in place. Today only
`voicechannels.cleanup.managed_only` sets it.

#### Feature dependencies (`dependsOn` metadata)

Some features only work when another feature is enabled. These hard
dependencies are declared once in the `dependsOn` field of each key's
`SettingMetadata` in `src/services/config-schema.ts` (read via the
`getDependencies(key)` accessor), so the Settings page, setup wizard, and
write-time validation can all share one source of truth. A key declares
`dependsOn` only when it is genuinely broken/empty without the target —
graceful aggregators like Rewind, which render only the sections that are
tracked, are intentionally **not** listed and are never blocked on enable.

Current hard dependencies:

| Setting                               | Requires                   |
| ------------------------------------- | -------------------------- |
| `leaderboard_roles.enabled`           | `voicetracking.enabled`    |
| `digest.enabled`                      | `voicetracking.enabled`    |
| `digest.include_achievements`         | `achievements.enabled`     |
| `achievements.enabled`                | `voicetracking.enabled`    |
| `celebrations.enabled`                | `achievements.enabled`     |
| `voicetracking.announcements.enabled` | `voicetracking.enabled`    |
| `core.updates.enabled`                | `core.updatecheck.enabled` |

**Write-time enforcement.** Every config write surface — `ConfigService.set`,
the Settings single-key save and section save, the YAML import, and the setup
wizard apply — validates these dependencies before persisting, so the rule
holds no matter how a value is changed:

- **Enabling** a key whose dependency is off is **rejected** with a message
  naming the unmet dependency (e.g. _"Cannot enable Achievements: requires
  Voice Tracking enabled (`voicetracking.enabled`) to be enabled. Enable it
  first."_). Enabling a feature **and** its dependency together in one wizard
  run or one section save is allowed — the batch is validated as a whole.
- **Disabling** a key while another enabled feature still depends on it is
  **blocked** (not silently cascade-disabled), with a message naming the
  dependents to turn off first. Disable the dependents, then the dependency.

Bulk/system writers that replace a whole consistent snapshot — reset-to-defaults
and the startup/env migrations — bypass the per-key check, since they never
leave the graph in a broken state.

#### Commands

- `ping.enabled` (bool, default: false)
- `quotes.enabled` (bool, default: false)

#### Reaction Roles

- `reactionroles.enabled` (bool, default: false)
- `reactionroles.message_channel_id` (string, default: "")
- `reactionroles.style` (string, default: "reaction"; one of: reaction, button, select)
- `reactionroles.group_role_colour` (string, default: "")
- `reactionroles.max_toggles` (number, default: 10)
- `reactionroles.toggle_window_seconds` (number, default: 30)

#### Leaderboard Role Rewards

- `leaderboard_roles.enabled` (bool, default: false)
- `leaderboard_roles.period` (string, default: "alltime") — `week` / `month` / `alltime`
- `leaderboard_roles.update_cron` (string, default: `"0 0 * * 1"`)
- `leaderboard_roles.tiers` (string, default: "") — comma-separated `topN:roleId`; edited on the Leaderboard Roles page's
  tier editor, so All settings does not list it (it is still exported and imported)
- `leaderboard_roles.announcement_channel_id` (string, default: "")

#### Quote System

- `quotes.channel_id` (string, default: "")
- `quotes.cooldown` (number, default: 60)
- `quotes.max_length` (number, default: 1000)
- `quotes.delete_roles` (string, default: "") — role IDs and/or role group references (`group:<id>`, `group:<id>+`)
- `quotes.header_enabled` (bool, default: true)
- `quotes.header_pin_enabled` (bool, default: true)
- `quotes.clear_on_sync` (bool, default: false)
- `quotes.vote_history_days` (number, default: 30)

#### Notices

- `notices.enabled` (bool, default: false)
- `notices.channel_id` (string, default: "")
- `notices.header_enabled` (bool, default: true)
- `notices.header_pin_enabled` (bool, default: true)

#### Polls

- `polls.enabled` (bool, default: false)
- `polls.default_duration_hours` (number, default: 24)
- `polls.cooldown_days` (number, default: 7)
- `polls.participation.enabled` (bool, default: false)
- `polls.participation.weekly_retention_weeks` (number, default: 12)
- `polls.turnout.retention_days` (number, default: 90)

#### Voice Channels

- `voicechannels.enabled` (bool, default: false)
- `voicechannels.category_id` (category, default: "")
- `voicechannels.cleanup.managed_only` (bool, default: false)
- `voicechannels.lobby.channel_id` (channel, default: "")
- `voicechannels.lobby.name` (string, default: "Lobby")
- `voicechannels.lobby.offlinename` (string, default: "Offline Lobby")
- `voicechannels.lobby.max_rooms` (number, default: 5)
- `voicechannels.lobby.room_window_seconds` (number, default: 60)
- `voicechannels.channel.prefix` (string, default: "🎮")
- `voicechannels.channel.suffix` (string, default: "")
- `voicechannels.controlpanel.enabled` (bool, default: true)
- `voicechannels.owner.grant_status` (bool, default: true)
- `voicechannels.presets.enabled` (bool, default: false)
- `voicechannels.presets.max_per_user` (number, default: 3)

#### Voice Tracking

- `voicetracking.enabled` (bool, default: false)
- `voicetracking.stats.top.enabled` (bool, default: false)
- `voicetracking.stats.user.enabled` (bool, default: false)
- `voicetracking.stats.leaderboard_max_results` (number, default: 50)
- `voicetracking.seen.enabled` (bool, default: false)
- `voicetracking.companions.enabled` (bool, default: false)
- `voicetracking.excluded_channels` (string, default: "")

#### Announcements

- `voicetracking.announcements.enabled` (bool, default: false)
- `voicetracking.announcements.channel_id` (channel, default: "")
- `voicetracking.announcements.schedule` (string, default: `"0 16 * * 5"`)
- `voicetracking.announcements.include_voice_stats` (bool, default: true)
- `voicetracking.announcements.include_accolades` (bool, default: true)
- `voicetracking.announcements.include_quote_of_week` (bool, default: true)
- `voicetracking.announcements.include_poll_turnout` (bool, default: true)
- `announcements.enabled` (bool, default: false)

#### Achievements

- `achievements.enabled` (bool, default: false)
- `achievements.announcements.enabled` (bool, default: true)
- `achievements.dm_notifications.enabled` (bool, default: true)

#### Milestone Celebrations

- `celebrations.enabled` (bool, default: false)
- `celebrations.channel_id` (string, default: "")

#### Weekly Digest

- `digest.enabled` (bool, default: false)
- `digest.cron` (string, default: `"0 9 * * 1"`)
- `digest.min_active_minutes` (number, default: 30)
- `digest.streak_min_minutes` (number, default: 30)
- `digest.include_achievements` (bool, default: true)

#### Rewind (Year-in-Review)

- `rewind.enabled` (bool, default: false)
- `rewind.nudge.enabled` (bool, default: false)
- `rewind.cron` (string, default: `"0 10 30 12 *"`)
- `rewind.min_minutes` (number, default: 60)

#### Birthdays

- `birthdays.enabled` (bool, default: false)
- `birthdays.cron` (string, default: `"0 * * * *"`)
- `birthdays.channel_id` (string, default: "")
- `birthdays.message` (string, default: `"🎂 Happy birthday, {user}! 🎉"`)
- `birthdays.mention` (bool, default: true)
- `birthdays.role_id` (string, default: "")
- `birthdays.role_duration_hours` (number, default: 24)
- `birthdays.change_cooldown_seconds` (number, default: 300)

#### Welcome Messages

- `welcome.enabled` (bool, default: false)
- `welcome.channel_id` (string, default: "")
- `welcome.message` (string, default: `"👋 Welcome to {server}, {user}!"`)
- `welcome.mention` (bool, default: true)
- `welcome.roles_message_id` (string, default: "")
- `welcome.rules_channel_id` (string, default: "")

#### Rules Acceptance

- `rules.enabled` (bool, default: false)
- `rules.channel_id` (string, default: "")
- `rules.role_id` (string, default: "") — a role that backs a role group is never granted (#1375)
- `rules.message` (string, default: the "Please read the server rules above ..." text)
- `rules.button_label` (string, default: "I accept the rules")
- `rules.message_id` (string, default: "")

#### Events

- `events.enabled` (bool, default: false)
- `events.category_id` (category, default: "")
- `events.announcement_channel_id` (channel, default: "")
- `events.timezone` (string, default: "")
- `events.channel_prefix` (string, default: "📅")
- `events.reminder_minutes` (number, default: 30)
- `events.create_lead_minutes` (number, default: 15)
- `events.default_duration_minutes` (number, default: 120)
- `events.channel_grace_minutes` (number, default: 15)
- `events.recurrence_enabled` (bool, default: true)
- `events.native.location` (string, default: "Voice channel in this server (see the event announcement)")
- `events.native.link_room` (bool, default: true)
- `events.groups.default_count` (number, default: 2)
- `events.groups.max_count` (number, default: 15)
- `events.groups.group_label` (string, default: "Team")
- `events.groups.leader_label` (string, default: "Leader")
- `events.max_active_per_host` (number, default: 0)

#### LFG (Looking for Group)

- `lfg.enabled` (bool, default: false)
- `lfg.channel_id` (channel, default: "")
- `lfg.expiry_minutes` (number, default: 60)
- `lfg.default_size` (number, default: 4)
- `lfg.max_active_per_user` (number, default: 1)
- `lfg.voice_channel.enabled` (bool, default: true)

#### Reminders

- `reminders.enabled` (bool, default: false)
- `reminders.max_pending` (number, default: 10)

#### Tickets

- `tickets.enabled` (bool, default: false)
- `tickets.category_id` (category, default: "")
- `tickets.staff_role_id` (role, default: "")
- `tickets.transcript_on_close` (bool, default: true)
- `tickets.max_open_per_member` (number, default: 1)
- `tickets.open_cooldown_seconds` (number, default: 300)

#### Privacy & Data Export

- `privacy.enabled` (bool, default: false)
- `privacy.export.max_items` (number, default: 5000)
- `privacy.delete.enabled` (bool, default: false)
- `privacy.delete.cooldown_hours` (number, default: 168)
- `privacy.tracking_opt_out.enabled` (bool, default: false)

#### Reaction Tracking

- `reactiontracking.enabled` (bool, default: false)
- `reactiontracking.excluded_channels` (string, default: "")

#### Name History

- `aka.enabled` (bool, default: false)
- `namehistory.enabled` (bool, default: false)
- `namehistory.retention_days` (number, default: 365)

#### Moderation

- `moderation.enabled` (bool, default: false)
- `moderation.retention_days` (number, default: 365)
- `core.moderation.enabled` (bool, default: false)
- `core.moderation.channel_id` (string, default: "")
- `moderation.cases.enabled` (bool, default: false)
- `moderation.cases.review_cron` (string, default: `"0 9 * * *"`)
- `moderation.cases.default_review_days` (number, default: 90)
- `moderation.cases.retention_days` (number, default: 0)
- `moderation.cases.history_grace_days` (number, default: 365)
- `core.moderation_review.enabled` (bool, default: false)
- `core.moderation_review.channel_id` (string, default: "")

#### Cleanup

- `voicetracking.cleanup.enabled` (bool, default: false)
- `voicetracking.cleanup.schedule` (string, default: `"0 0 * * *"`)
- `voicetracking.cleanup.retention.detailed_sessions_days` (number, default: 400)
- `voicetracking.cleanup.retention.monthly_summaries_months` (number, default: 6)
- `voicetracking.cleanup.retention.yearly_summaries_years` (number, default: 1)

#### Message Tracking

- `messagetracking.enabled` (bool, default: false)
- `messagetracking.excluded_channels` (string, default: "")
- `messagetracking.cleanup.enabled` (bool, default: false)
- `messagetracking.cleanup.schedule` (string, default: `"0 3 * * *"`)
- `messagetracking.cleanup.retention.detailed_days` (number, default: 400)

#### Rate Limiting

- `ratelimit.enabled` (bool, default: false)
- `ratelimit.max_commands` (number, default: 5)
- `ratelimit.window_seconds` (number, default: 10)
- `ratelimit.bypass_admin` (bool, default: true)
- `ratelimit.max_components` (number, default: 15)

#### Command Metrics (persisted analytics)

`MonitoringService` keeps live, in-memory per-command counters and also
persists them to MongoDB in daily buckets so they survive restarts and feed
the Web UI's **Command Metrics** dashboard (`/admin/metrics`). Writes are
batched (every few minutes, never per-invocation) and pruned by a TTL index.

- `monitoring.metrics_persistence.enabled` (bool, default: true) — when off,
  command metrics stay in-memory only and nothing is written to MongoDB.
- `monitoring.metrics_retention_days` (number, default: 30) — days to keep
  persisted daily buckets before the TTL index prunes them. Must be at least
  `1`: the TTL index needs a finite window, so this is the one retention key
  where `0` is refused rather than meaning "keep forever".

#### Audit Logs (operator visibility)

Two audit trails record who did what and when. Both are cross-cutting
operator-visibility features rather than user-facing toggles, so they record
by default; each has a daily cleanup job that prunes rows past its retention
window (staggered at 03:00 / 03:15 server time to avoid contention).

- `core.command_audit.enabled` (bool, default: true) — record one row per
  Discord slash-command invocation (who, what, when, outcome), and one per
  button, select-menu or modal interaction under a fixed `component:<handler>`
  name (never the custom id, the submitted text or the error message; at most
  30 rows per member per minute). Raw command arguments are never stored.
- `core.command_audit.retention_days` (number, default: 90) — days to keep
  slash-command audit rows before the daily cleanup (03:00) prunes them. Set
  to `0` to keep history forever.
- `core.web_audit.retention_days` (number, default: 90) — days to keep WebUI
  audit-log rows (one per state-changing WebUI request) before the daily
  cleanup (03:15) prunes them. Set to `0` to keep history forever. WebUI
  audit rows are always written, so there is no separate enable toggle.
- `adoption.snapshot.retention_days` (number, default: 90) — days to keep a
  server-adoption snapshot (the saved prior state used to roll a change back)
  before the daily cleanup (04:00) prunes it. Set to `0` to keep snapshots
  forever. A snapshot that is still being applied is never pruned.
- `adoption.role_groups.sync_policy` (string, default: `flag`) — what happens
  when a role group and its Discord role drift apart: `flag` only shows and logs
  the drift, `adopt` makes the group follow the Discord change, `enforce`
  re-applies the group through the adoption engine (snapshotted). A group can
  override it on its own edit form. A deleted role is only recreated under
  `enforce`.
- `adoption.role_groups.reconcile_enabled` (bool, default: true) — periodically
  compare role groups with their Discord roles, to catch changes made while the
  bot was offline.
- `adoption.role_groups.reconcile_cron` (cron, default: `*/30 * * * *`) —
  schedule for that reconcile.

#### Guild scope

KoolBot serves the one server named by `GUILD_ID`. Events from any other server
the bot has been added to (voice, messages, reactions, polls, audit-log entries,
member joins and the like) are ignored, and a warning naming the server is logged
once. `core.guild_scope.leave_other_guilds` (default `false`) additionally makes
the bot leave every server other than `GUILD_ID`, at startup and whenever it is
added to one; turning it on in the Web UI takes effect immediately. It is off by
default so an operator who deliberately keeps the bot in a second server is never
surprised by it.

#### Web UI sign-in link delivery

`core.webui.link_delivery` (default `dm`) controls how `/me` and `/config` hand out
the single-use sign-in link: `dm` sends a direct message and falls back to an
ephemeral reply when the member's DMs are closed; `ephemeral` replies in the channel,
visible only to the invoker (no DM needed). Saved changes apply to the next command.

`core.webui.signin_cooldown_seconds` (default `60`, `0` = off) is the minimum time between
sign-in links for one member. Each link replaces the previous one, so this bounds how fast
one member can create sign-in sessions. A member who asks too soon is told how long to
wait; the timer starts only when a link was actually issued and resets on restart.

#### Discord Logging (bot events posted to Discord channels)

`DiscordLogger` can mirror bot events into guild text channels as embeds. Each
category is a pair of keys: an `enabled` toggle and the `channel_id` it posts
to. Both live under the **core** category on the Settings page. Nothing is
posted while a category is disabled or its channel id is empty. Saved changes
apply to the next log message — no restart is needed.

| Key                                                                    | Type           | Default        | Events                                                                                                    |
| ---------------------------------------------------------------------- | -------------- | -------------- | --------------------------------------------------------------------------------------------------------- |
| `core.startup.enabled` / `core.startup.channel_id`                     | bool / channel | `false` / `""` | Startup, shutdown, DB connection, Discord command registration (success or failure)                       |
| `core.errors.enabled` / `core.errors.channel_id`                       | bool / channel | `false` / `""` | Startup failures once the log is ready; an unexpected clean-up run failure (see below)                    |
| `core.cleanup.enabled` / `core.cleanup.channel_id`                     | bool / channel | `false` / `""` | Voice-session cleanup results (rows removed / aggregated)                                                 |
| `core.config.enabled` / `core.config.channel_id`                       | bool / channel | `false` / `""` | Nothing at present (a settings reload is not reported)                                                    |
| `core.cron.enabled` / `core.cron.channel_id`                           | bool / channel | `false` / `""` | Digest and Rewind nudge summaries, birthday and event changes, crashed scheduled runs (see below)         |
| `core.moderation.enabled` / `core.moderation.channel_id`               | bool / channel | `false` / `""` | Recorded moderation actions plus the member's earlier actions (needs `moderation.enabled`)                |
| `core.moderation_review.enabled` / `core.moderation_review.channel_id` | bool / channel | `false` / `""` | Daily summary of moderation cases that need a decision (needs `moderation.cases.enabled`)                 |
| `core.updates.enabled` / `core.updates.channel_id`                     | bool / channel | `false` / `""` | One-time note when the update check first sees a newer KoolBot release (needs `core.updatecheck.enabled`) |
| `core.role_groups.enabled` / `core.role_groups.channel_id`             | bool / channel | `false` / `""` | Role group drift (a role edited or deleted in Discord) and what the sync did about it                     |

The error category posts a startup failure that happens after the Discord log is ready, and a message
activity or voice channel clean-up run that fails unexpectedly. It does not post a startup failure before
the logger exists, database errors inside a clean-up run (they are in the bot's log), or a database
that is not connected (that is a failed scheduled run, in the cron category).

The cron category posts a summary of each weekly digest and Rewind nudge run, a birthday run that
announced someone or removed a role (quiet runs are not posted), an event that changed (for example
its state or channel) or was ended by hand (not every scan), and a run that crashed in a job on the shared
scheduler (digest, birthdays, Rewind nudge, events, reminders, LFG, leaderboard roles, case review, role
groups and the clean-up jobs). Polls, scheduled announcements and errors a job handles itself are not
posted. A quiet channel does not mean a job did not run.

Point every category at one channel for a single consolidated log, or split
them (e.g. `#bot-status` for startup, `#admin-alerts` for errors).

#### Update check (running version vs latest release)

- `core.updatecheck.enabled` (bool, default: true) — compare the running
  version with the latest KoolBot release on GitHub and show the result on the
  Web UI dashboard, with an "update available" badge on every admin page. It
  checks at startup, every 12 hours and when an admin clicks **Check now**. The
  check is an anonymous `GET` of public release metadata
  (`api.github.com/repos/lonix/koolbot/releases/latest`). It sends nothing
  about this instance: no version, guild or identifier, only a generic
  `User-Agent`. Turn it off for air-gapped or privacy-strict installs; the Web
  UI then shows only the running version.

The optional `core.updates.*` log category above posts a one-time note when a
newer release is first seen. The announced version is remembered across
restarts, so the note is not reposted.

### Bootstrap env vars (read-only in Web UI)

- `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID`, `MONGODB_URI`
- `NODE_ENV`, `DEBUG`
- `WEBUI_ENABLED`, `WEBUI_BASE_URL`, `WEBUI_SESSION_SECRET`
- `WEBUI_SESSION_TTL_MINUTES`, `WEBUI_SESSION_LIFETIME_HOURS`,
  `WEBUI_INACTIVITY_TIMEOUT_MINUTES`
- `WEBUI_TRUST_PROXY`
- `GUILD_MEMBERS_INTENT`

`METRICS_ENABLED` and `METRICS_TOKEN` are also `.env`-only but are not listed
on the Bootstrap page.

These are visible on the Web UI's **Environment** page (secrets show as configured or unset only).
Edit them in `.env` and restart the bot to change them.

`WEBUI_INACTIVITY_TIMEOUT_MINUTES` is the length of the sliding window: a
session ends when that long passes without a real request. A page load, a form
save and a running job's status check count; the top bar's countdown check, a
mouse move and a key press do not. `WEBUI_SESSION_LIFETIME_HOURS` is the hard cap
from sign-in, whatever the activity. The **Your session** panel on the
**Environment** page shows both as they apply, with when the session was issued
and when the previous request was. [WEBUI.md](WEBUI.md#what-counts-as-activity)
lists what counts and what does not.

---

## 📚 Related Documentation

- **[README.md](README.md)** — Bot overview and quick start
- **[WEBUI.md](WEBUI.md)** — Web UI setup, magic-link flow, reverse-proxy guidance
- **[COMMANDS.md](COMMANDS.md)** — Complete command reference
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** — Common issues and solutions

---

<div align="center">

**Questions?** Check the [troubleshooting guide](TROUBLESHOOTING.md) or [open an issue](https://github.com/lonix/koolbot/issues)

</div>
