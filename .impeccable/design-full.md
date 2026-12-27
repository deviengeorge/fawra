---
name: حساب الروم
description: Football TV broadcast graphics for splitting a PlayStation room bill.
colors:
  field: "#10261c"
  field-deep: "#0a1a13"
  field-line: "#3d6650"
  strap: "#e6ece4"
  ink: "#0d1f16"
  ink-soft: "#3f5a4a"
  soft: "#a9c2b2"
  clock: "#f2c71b"
  live: "#d4281c"
  hairline: "#cbd6cc"
typography:
  display:
    fontFamily: "Changa Variable, sans-serif"
    fontSize: "clamp(2.6rem, 12vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 1.25
  headline:
    fontFamily: "Changa Variable, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.25
  title:
    fontFamily: "Changa Variable, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 800
    lineHeight: 1.25
  clock:
    fontFamily: "Changa Variable, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 700
    lineHeight: 1
  action:
    fontFamily: "Changa Variable, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 700
    lineHeight: 1.6
  body:
    fontFamily: "Alexandria Variable, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Alexandria Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: "0px"
  xs: "2px"
  card: "24px"
  button: "14px"
spacing:
  hair: "2px"
  sm: "8px"
  md: "16px"
  section: "72px"
components:
  button:
    backgroundColor: "{colors.strap}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    padding: "5.6px 17.6px"
    height: "48px"
  button-go:
    backgroundColor: "{colors.clock}"
    textColor: "{colors.ink}"
    height: "56px"
  button-danger:
    backgroundColor: "{colors.live}"
    textColor: "{colors.strap}"
  button-ghost:
    textColor: "{colors.strap}"
    rounded: "{rounded.button}"
  input:
    backgroundColor: "{colors.strap}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "10.4px 12.8px"
  name-strap:
    backgroundColor: "{colors.strap}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12.8px 16px"
  name-strap-big:
    backgroundColor: "{colors.clock}"
    textColor: "{colors.ink}"
  scorebug-clock:
    backgroundColor: "{colors.clock}"
    textColor: "{colors.ink}"
    typography: "{typography.clock}"
  nav-item:
    backgroundColor: "{colors.field-deep}"
    textColor: "{colors.soft}"
  nav-item-active:
    backgroundColor: "{colors.clock}"
    textColor: "{colors.ink}"
---

# Design System: حساب الروم

## Overview
**Creative North Star: "The Match Broadcast"**

The night is a televised match. Players are on the pitch or on the bench, a change is a substitution, and the bill is the full-time card. The interface is the graphics package laid over that match: a solid night pitch green field, white name straps, yellow clock blocks and a red live dot.

Everything is flat and solid, in rounded app cards, so it reads at a glance on a phone passed around a room. It rejects the dark neon gaming dashboard: no gradients, no glows, no shadows. The layout is Arabic right-to-left and both surfaces (landing and app) share one theme file.

**Key Characteristics:**
- Solid night pitch green field, never a gradient.
- Rounded white cards and buttons.
- Yellow marks time, money and the current choice.
- Changa for names and numbers, Alexandria for reading.
- Flat: separation by tone and gaps, not shadow.

## Colors
A saturated broadcast palette: one green field, white straps, one yellow and one red with fixed jobs.

### Primary
- **Broadcast night pitch green** (`field`): page and sheet background, action bar, receipt header.

### Secondary
- **Clock Yellow** (`clock`): clock blocks, money, primary action, active nav, selected toggle, focus ring, warnings.

### Tertiary
- **Live Red** (`live`): live dot and running-mode badge, stop and delete buttons.

### Neutral
- **Deep night pitch green** (`field-deep`): pitch, list rows, totals, nav bar, table head.
- **Pitch Line** (`field-line`): ghost outlines and separators on the field.
- **Strap White** (`strap`): straps, buttons, inputs, scorebug, table, receipt.
- **Strap Ink** (`ink`) and **Soft Ink** (`ink-soft`): text and secondary text on white.
- **Floodlight Sage** (`soft`): secondary text on the field, idle nav, selected bench chip.
- **Strap Hairline** (`hairline`): row dividers inside white tables and receipts.

### Named Rules

**The Yellow Scoreboard Rule.** Clock Yellow is for time, money, the primary action and the current selection (plus focus and warnings). Text on it is always Strap Ink.

**The Live Red Rule.** Red means the meter is running or an action stops or destroys. It is never decoration.

## Typography
**Display Font:** Changa Variable (sans-serif). **Body Font:** Alexandria Variable (sans-serif). Both self-hosted, both Arabic-capable; Changa is heavy and compact like broadcast lettering.

### Hierarchy
- **Display** (800, clamp(2.6rem, 12vw, 5.5rem), 1.25): Landing headline only.
- **Headline** (800, 2.25rem, 1.25): App page titles.
- **Title** (800, 1.35rem, 1.25): Section heads and strap names.
- **Clock** (700, 2.1rem, 1): Running room clock, tabular figures.
- **Action** (700, 1.1rem, 1.6): Button labels.
- **Body** (400, 1rem, 1.6): Reading text.
- **Label** (400, 0.875rem, 1.6): Field labels, muted notes.

### Named Rules

**The Two Voices Rule.** Changa carries names, numbers, headings and buttons; Alexandria carries everything read as a sentence.

## Layout
A single centered column: 32rem in the app, 40rem on the landing page. App padding is 1.25rem 1rem with 13rem at the bottom to clear the fixed layers: the action bar at the thumb sits above a five-item bottom nav, and both respect the safe area. Stacks are tight (0.5rem; 2px between straps and rows), and landing sections are 4.5rem apart. Sizing is fluid through `clamp` and max-width; there are no width breakpoints.

## Elevation & Depth
Flat. Depth is tonal: night pitch green field, Deep night pitch green wells, white straps on top. The bottom sheet is set off by a dimmed backdrop (rgb(2 9 6 / .8)).

### Named Rules

**The Flat Feed Rule.** No drop shadows. Outlines are drawn with inset 1.5px lines; surfaces separate by tone and gaps.

## Shapes
Cards, scorebug, lists and wells have 24px corners (`--radius`); buttons and inputs 14px (`--radius-btn`), list rows 18px. The strap cut (bottom-left corner sliced 14px, `--cut`) stays on the selected player chips. Separators are 2px Pitch Line rules or gaps. Row actions are round icon buttons.

## Components
### Buttons
Solid blocks in Changa. Default is white with ink, at least 3rem tall. `go` is yellow, 3.5rem, 1.4rem text. `danger` is red with white. `ghost` is transparent with an inset 1.5px Pitch Line outline. `small` is 2.25rem. Hover dims to 94% brightness, press scales to 0.97, disabled is 45% opacity, focus is a 3px yellow outline offset 2px. The landing call to action is a yellow strap with the slanted cut and an inward ink focus ring.

### Inputs
White, ink text, 2px radius, no border, labels stacked above in 0.875rem. Fieldsets open with a 2px Pitch Line rule. Errors are bold yellow text.

### Name Strap
The list shape: white rounded card, 800 Changa name with a Soft Ink line beneath. The big variant is solid yellow for the lead item. A money figure sits in a yellow block.

### Home
App bar, then the live match widget (yellow card) or a swipeable room carousel (CSS scroll snap), then two stat tiles once history exists.

### Scorebug (signature)
A white bar with room name and mode, butted against a yellow clock block. While running, the mode turns red with a blinking round dot.

### Pitch and Bench (signature)
The pitch is a Deep night pitch green well. A selected player is a white cut strap (Sage if selected but not yet applied); an unselected one is an outlined chip. A playing player's cost gets a yellow block. Players slide between the two in 0.3s; a fifth selection shakes the chip.

### Navigation
Fixed bottom bar in Deep night pitch green, line icons over 0.7rem labels; the active item is a solid yellow block with ink.

### Bottom Sheet
Dialogs rise from the bottom in 0.28s on the field colour with rounded top corners, a grab bar and a round close button; confirms put the two choices side by side.

## Do's and Don'ts
### Do:
- Do build lists of people and records as rounded cards.
- Do set running figures with tabular numerals and wrap clock strings in `bdi` for RTL.
- Do keep touch targets at 48px or more for main actions.
- Do use logical properties (inline, block) so RTL holds.
- Do stop all animation under `prefers-reduced-motion`.
- Do label example names and amounts as examples.

### Don't:
- Don't use gradients, glows or shadows.
- Don't drift toward a dark neon gaming dashboard.
- Don't round corners beyond 24px.
- Don't put white or yellow text on Clock Yellow; use Strap Ink.
- Don't imply affiliation with Sony or PlayStation.
