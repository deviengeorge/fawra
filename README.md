# فورة (Fawra)

**English** · [العربية](README.ar.md)

Split a PlayStation room check among friends: each one pays for the time they
actually played, plus their own orders. Built for rooms in Egypt, so the app
itself is in Egyptian Arabic.

### [Open the app](https://hesab-elroom.vercel.app/app/) · [Landing page](https://hesab-elroom.vercel.app)

No account, no server, works offline.

![Match screen, check and receipt](docs/media/hero.png)

## What it does

- A separate clock for every player
- Single price for 1-2 players, Multi for 3-4, switched automatically
- A reminder to tell the staff whenever the room meter has to change
- A draw (قرعة) for who plays and who waits
- Orders go on whoever took them
- Receipt over WhatsApp, as an image or a message
- Match results, and who is الكوز (let in the most goals)
- History with who still owes, plus backup and restore

## How to use it

<table>
<tr>
<td width="33%" valign="top"><img src="docs/media/room-form.png" alt="Room form"><br><b>1. Add the room</b><br>In <b>الرومات</b>: Single and Multi price per hour, and the menu. Once per room.</td>
<td width="33%" valign="top"><img src="docs/media/home.png" alt="Home"><br><b>2. Start a session</b><br>Tap the room, then <b>+ ضيف للروم</b> for everyone present. Being in the room costs nothing.</td>
<td width="33%" valign="top"><img src="docs/media/live-idle.png" alt="Players on the bench"><br><b>3. Pick who plays</b><br>Tap players on the bench, up to 4, then <b>ابدأ</b>. Can't agree? <b>قرعة</b> draws the teams and the queue.</td>
</tr>
<tr>
<td valign="top"><img src="docs/media/alert.png" alt="Staff alert"><br><b>4. Tell the staff</b><br>The app says when to start, stop or switch the meter.</td>
<td valign="top"><img src="docs/media/live-subs.png" alt="Substitution"><br><b>5. Substitute</b><br>Tap who comes in or goes out, then apply. Clocks and price follow.</td>
<td valign="top"><img src="docs/media/orders.png" alt="Orders"><br><b>6. Add orders</b><br>In <b>الطلبات</b>: tap the item, then who took it.</td>
</tr>
<tr>
<td valign="top"><img src="docs/media/result.png" alt="Match results"><br><b>7. Save results</b><br>Optional: <b>+ سجّل نتيجة</b> after a match.</td>
<td valign="top"><img src="docs/media/check.png" alt="Check"><br><b>8. Settle</b><br><b>الحساب</b> stops the clock. Fix times or the shop's total if needed, then <b>تم الدفع</b>.</td>
<td valign="top"><img src="docs/media/receipt.png" alt="Receipt"><br><b>9. Send receipts</b><br>Each player's share, as an image or a WhatsApp message.</td>
</tr>
</table>

Shortcuts: long press a player or a menu item. **إيقاف** (stop) needs a long press,
so a stray tap never stops the clock.

## How the money is split

1. Every stretch with the same players is priced on its own: time × Single or Multi price.
2. That price is divided between the players on it.
3. Each player's stretches are added, rounded **up once** to a whole pound.
4. Their own orders are added.

Example at 100 EGP per hour: Ali and Omar play 15 minutes, then Ali plays 45 more
alone. Omar pays 13, Ali pays 88.

## More screens

<table>
<tr>
<td width="20%"><img src="docs/media/landing.png" alt="Landing page"></td>
<td width="20%"><img src="docs/media/match.png" alt="Live match"></td>
<td width="20%"><img src="docs/media/draw.png" alt="Draw"></td>
<td width="20%"><img src="docs/media/history.png" alt="History"></td>
<td width="20%"><img src="docs/media/backup.png" alt="Backup"></td>
</tr>
</table>

## Install on your phone

Open [the app](https://hesab-elroom.vercel.app/app/), then:

- **Android:** browser menu, "Add to Home screen"
- **iPhone:** Share button, "Add to Home Screen"

## Your data

Everything stays in your browser on your phone. Clearing browser data deletes it,
so save a backup file from **النسخة** now and then.

## Development

React, TypeScript, Vite, Tailwind CSS, installable PWA. Hosted on Vercel.

```bash
npm install
npm run dev                      # local development
npm test                         # money, periods, backup parsing
npx playwright install chromium  # once
npm run test:e2e                 # browser tests
npm run build                    # production build
```

Redraw the images above (needs Python Playwright):

```bash
SHOTS=/some/dir npm run test:e2e shots
SHOTS=/some/dir python scripts/mockups.py
```

More: [product notes](PRODUCT.md) · [design system](DESIGN.md) ·
[behavior and money rules](docs/superpowers/specs/2026-12-27-playstation-room-design.md) ·
[open items](docs/TODO.md)

---

Independent project, not affiliated with Sony or PlayStation.
