# Quests

Quests are free challenges that the instance operator creates for members. A member starts a quest, does the task and claims the reward. A quest can give a profile badge. There are no ads, sponsors, payments or outside services.

This is not Discord's sponsored Quests system. The official client's sponsored Quests and Orbs stay removed by the `FosscordQuests` plugin. The client's Quests tab is configured to show this instance's own page at `/quests` in an iframe.

## Tasks

Each quest has one task type and a target:

| Task | Counts when |
| --- | --- |
| `MESSAGE` | A member sends a message. Bots and system messages do not count. |
| `REACTION` | A member adds a reaction to a message. |
| `VOICE_MINUTE` | A member spends a full minute in a voice channel. |

Progress only counts after the member starts the quest. The server stores one progress row per member and quest. Progress stops at the target.

Voice time comes from the member's current voice state. A ticker adds whole minutes every 60 seconds, and a member who leaves or switches channel is synced before the old state is replaced. The member page also syncs voice time when it loads. A partial minute carries over to the next sync, so time is not lost or counted twice.

## Rewards

A quest can name a profile badge from the existing badge library. When a member claims a completed quest, the server adds the badge to `users.badge_ids` in the same transaction that marks the quest claimed. Claiming twice is safe: the badge is added only once and the second request reports that the reward was already claimed. A quest without a badge says **No reward** on the member page and in the claimed tab.

The staff badge is reserved for staff and is not offered as a quest reward. Operators create other badges on the admin **Profile badges** page first, then choose one on the **Quests** page.

## Member page

`/quests` is a standalone page. It reads the web client's token from `localStorage` on the same origin, so a signed-in member sees their own progress. It lists available and claimed quests and has buttons to start a quest and claim a reward. It refreshes every 60 seconds while the tab is visible.

The client's Quests tab renders the same page. The tab keeps Discord's Quests label but the content is local.

## Admin

The admin dashboard has a **Quests** page under Customization. Operators create, edit and delete quests there. Each quest has a name, description, task type, target, reward badge, start and end time, and an enabled switch. The table shows how many members started, completed and claimed each quest.

Changing a task resets the unclaimed progress on that quest. Changing a target rechecks completion for unclaimed members. A quest that has claimed rewards cannot change its task or reward, so an earned badge never points at another task.

The API is under `/api/v9/admin/quests` and needs the `OPERATOR` right:

| Method | Path | Use |
| --- | --- | --- |
| `GET` | `/admin/quests` | List quests with counts. |
| `POST` | `/admin/quests` | Create a quest. |
| `PATCH` | `/admin/quests/:quest_id` | Edit a quest. |
| `DELETE` | `/admin/quests/:quest_id` | Delete a quest and its progress. |

An instance holds up to 100 quests. Targets are whole numbers from 1 to 1,000,000. A quest must end after it starts.

## Member API

The member routes need a normal session:

| Method | Path | Use |
| --- | --- | --- |
| `GET` | `/quests/@me` | Active quests with the member's progress. |
| `GET` | `/quests/@me/claimed` | Claimed quests. |
| `GET` | `/quests/:quest_id` | One quest. |
| `POST` | `/quests/:quest_id/enroll` | Start a quest. This is safe to repeat. |
| `POST` | `/quests/:quest_id/claim-reward` | Claim a completed quest. This is safe to repeat. |

The older `/quests/decision`, `/quests/get-decisions`, heartbeat, video-progress and console routes stay as empty compatibility answers.

## Database

`quests` holds the definition. `quest_progress` holds one row per member and quest with the progress, start time, completion time, claim time and the last voice sync point. Deleting a quest deletes its progress. Deleting a user deletes their progress. The PostgreSQL and SQLite migrations are `1794000000000-Quests.ts`.
