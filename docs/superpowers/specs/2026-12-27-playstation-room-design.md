# PlayStation Room Calculator: Design

Date: 2026-12-27

## Purpose

A group of friends plays in PlayStation rooms in Egypt. The app splits the check
fairly: each person pays for the time they actually played plus what they ordered.

## Stack

- React, TypeScript, Vite, React Router, Motion (animations)
- vite-plugin-pwa: installable, works offline
- Hosted on Vercel as a static site. No server, no login, no database
- One phone operates the app
- UI in Egyptian Arabic, right-to-left, Western digits (0-9), self-hosted Arabic font

## Data

All stored in `localStorage`, with a schema version number.

- **Player:** id, name
- **Room:** id, name, single price per hour, multi price per hour, items
- **Item:** id, name, price (whole EGP)
- **Session:** room snapshot (name, prices, items), session players, periods,
  orders, status (open or paid), date
- **Session player:** id, name. Added to the room from the Players list at any
  time, so late friends can join. Adding does not start a timer
- **Period:** start timestamp, end timestamp (`null` while running), player ids
  (1 to 4)
- **Order:** player id, item name, price

Players, rooms, prices and items can be added, edited and deleted at any time.
A session copies what it needs when it starts, so later changes never alter a
running or finished session. The open session's own prices can be corrected from
its screen; the saved room is not changed. Renaming a player also renames them in the open
session.

## Screens

1. **Home:** start a session, open the running one, history
2. **Players**
3. **Rooms:** prices and item menu per room
4. **Live session:** choose players, start, stop, timers, orders
5. **Check:** edit periods, totals per player, mark as paid
6. **History:** past sessions and their receipts
7. **Backup:** export and import

Only one session can be open at a time. An open session can be stopped and
started again any number of times, or discarded after a confirmation. Going to
the check or marking paid stops the timer first.

## Live session rules

- Start by picking a room
- Two separate actions: **add to room** (present, 0:00, pays no play time) and
  **tap to play** (timer counts). Only session players can be tapped or order.
  Any number can be in the room
- 1-2 selected players = Single, 3-4 = Multi. A fifth cannot be selected. The
  limit is per period, not per session
- Tapping players only edits a draft selection. A Start / Apply button commits it
  with one timestamp: it closes the running period and opens a new one
- Stop closes the period. Sitting in the room without playing costs nothing
- Applying an empty selection stops the timer
- Committing shows at most one blocking alert telling the group to inform the
  staff, when the timer starts, stops, or switches between Single and Multi
- Each player shows their own live timer
- Orders: tap an item, then the one player who took it. Orders can be removed.
  Items are never shared. Anyone in the room can order
- Timers are computed from timestamps, so locking the phone or closing the app
  loses nothing

## Editing periods

Before marking the session paid, each period's start, end and players can be
changed, and periods can be added or deleted. The editor works on full date and
time (a session can cross midnight) and marks next-day times. The app rejects a
period that does not end after it starts, lies in the future, or overlaps
another. One period starting exactly when the previous ends is valid.

## Money

Times are computed from milliseconds with no intermediate rounding; the final
round-up uses integer math. Each period is split on its own:

1. Period cost = its time × the hourly price of its mode
2. Each player on it pays that cost ÷ the number of players on it

So the same half hour costs each player less when 4 play than when 3 do.
Per player: play cost = sum of their parts, **rounded up once** to a whole pound.
Total = play cost + their orders.

Everyone in the room is listed with a total, 0 EGP if they neither played nor
ordered. Those with play time or orders get a receipt.

The room's check = (exact Single cost + Multi cost, rounded up) + all orders. The
check screen shows it next to the sum of player totals, which can exceed it by a
few pounds.

Example, Single at 100 EGP per hour: Ali and Omar play 15 minutes, then Ali plays
45 minutes with nobody else. Room time is 60 minutes, cost 100. Omar pays half of
the first 15 minutes, 12.5 rounded up to 13. Ali pays 87.5, rounded up to 88.

If the shop charges a different amount (rounding, discount), it can be entered
before marking paid. Orders keep their prices; play shares scale to the rest, each
still rounded up once.

## Ending and receipts

Marking a session paid locks it and saves it to history.

Once the timer is stopped, before or after paying, each player gets a receipt: date, room, play cost,
items with prices, total. Shared as a PNG drawn on a
canvas on the phone (`receiptImage.ts`), or as a WhatsApp text message.
A toggle in the receipt adds each stretch the player was on: from, to, duration
in words, mode, who with and that stretch's price.

Each player card also has a WhatsApp button that sends only that player's share
(`wa.me`, to the optional number saved on the player).

Share opens the phone's share sheet, where the user picks WhatsApp and the
contact. Where file sharing is unsupported, the file downloads instead.

## Settings

The last tab (الإعدادات): sound on/off, transfer number, backup, and erase all data
(confirms first and offers to save a backup; the sound choice is kept).

## Backup

- Export: one JSON file with all data, shareable to Drive or WhatsApp
- Import: validates the file and version, asks for confirmation, then replaces all
  data. An invalid file changes nothing

## Code layout

- `src/pages/`: one component per screen
- `src/components/`: shared UI
- `src/lib/`: money, periods, storage. Pure functions, no React

## Testing

Vitest on `src/lib/`: mode splitting, rounding (no floating point error that adds
a pound), period validation, backup import. UI is checked by hand on the phone.

## Out of scope

Online sync, live view on other phones, accounts, shared items, more than 4
players on screen, more than one running session.

## Transfer number, debts, backup reminder (2026-12-28)

- One InstaPay address or wallet number (`payTo`, data v4), set on the check; added to WhatsApp messages and the receipt.
- السجل lists who still owes from paid sessions where at least one person was ticked; a session with no ticks counts as settled.
- Home asks for a backup after 3 paid sessions since the last save or restore.

## Match results

- A new session offers the last session's players in one tap.
- A result is winners, losers and the goals of each. Saving it leaves the lineup
  alone: losers often play again (rematch, 2 against 1). Bench them by hand.
- الكوز: most goals taken in lost matches in this session; ties share it.
- Data version 5 adds the optional `matches` list on a session.

## Sounds, vibration, effects (2026-12-28)

Football broadcast sounds, made with Web Audio (`src/lib/feedback.ts`): no audio files.

| Moment | Sound | Effect |
|---|---|---|
| Kick-off, substitution, زبون joins the room | short whistle | chip pops in |
| Mode switch, stop undone | two beeps | staff alert shakes |
| Clock stopped | three whistles | yellow flash |
| Order added | click | count bumps |
| Match result saved | crowd cheer | winner bounces |
| Marked paid | coin | tick stamps |

- Each moment also vibrates. iPhone Safari cannot vibrate
- Ordinary buttons stay silent
- The home speaker button turns sound and vibration off; kept per phone (`ps-room-muted`), not in the backup
- Reduced motion turns the effects off, not the sounds

## Shuffle (قرعة)

- From the match screen: untick who is not playing, pick Single (2) or Multi (4), draw.
- Result shows the two teams and the waiting order. Drawing alone changes nothing.
- إغلاق closes. طبّق (small) puts the drawn players on the pitch, pending, and saves the order as the session's `queue` (data version 6). The clock starts only from the usual button.

## Budget cap

- Optional per زبون, per session (`budgets`, data version 7), set from their card on the check or their long-press menu.
- From 80% of it: amber "قرب يخلص". At 100%: red, and one alarm on the live screen.
- A warning only: the clock never stops by itself.

## Who paid the shop

- Optional per session (`payerId`), picked on the check once the clock stops. Picking again clears it.
- With a payer, everyone not ticked owes them; no ticks needed. Sessions without one work as before.
- السجل nets the two directions between each pair across nights.
- The debt message names the payer and leaves out the saved transfer number, which may not be theirs.

## Moving a session to another phone

- Settings holds the phone owner's name; a session remembers who started it.
- The sender uploads the session and shows a QR and link, valid for 5 minutes. The dialog blocks, so the session cannot change meanwhile.
- The receiver previews, then takes it. Only the first taker wins. It cannot be taken while another session is open there.
- Once taken, the sender's copy is removed. Cancel or expiry keeps it.
- On iPhone a scanned link opens Safari, not the installed app: Home has "receive by link" to paste it.
