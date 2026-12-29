---
name: فورة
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

# Design System: فورة

<!-- impeccable:design-map -->
Name: فورة
Colors: primary: field #10261c; secondary: clock #f2c71b; tertiary: live #d4281c; neutral: field-deep #0a1a13; neutral: field-line #3d6650; neutral: strap #e6ece4; neutral: ink #0d1f16 (+3 more in the sidecar)
Fonts: Changa Variable (display, headline, title, clock, action); Alexandria Variable (body, label)
Type sizes: display clamp(2.6rem, 12vw, 5.5rem), headline 2.25rem, title 1.35rem, clock 2.1rem, action 1.1rem, body 1rem, label 0.875rem
Spacing: hair 2px, sm 8px, md 16px, section 72px
Radius: none 0px, xs 2px, card 24px, button 14px
North Star: "The Match Broadcast"
Rules:
- The Yellow Scoreboard Rule. Clock Yellow is for time, money, the primary action and the current selection (plus focus and warnings).
- The Live Red Rule. Red means the meter is running or an action stops or destroys.
- The Two Voices Rule. Changa carries names, numbers, headings and buttons; Alexandria carries everything read as a sentence.
- The Flat Feed Rule. No drop shadows.
Don't:
- Don't use gradients, glows or shadows.
- Don't drift toward a dark neon gaming dashboard.
- Don't round corners beyond 24px.
- Don't put white or yellow text on Clock Yellow; use Strap Ink.
- Don't imply affiliation with Sony or PlayStation.
Do:
- Do build lists of people and records as rounded cards.
- Do set running figures with tabular numerals and wrap clock strings in `bdi` for RTL.
- Do keep touch targets at 48px or more for main actions.
- Do use logical properties (inline, block) so RTL holds.
- Do stop all animation under `prefers-reduced-motion`.
- Do label example names and amounts as examples.
Components (14): Buttons, Inputs, Name Strap, Home, Scorebug (signature), Navigation, Bottom Sheet, Primary Button, Go Button, Danger Button, Ghost Button, Input, Scorebug, Bottom Nav
Full: .impeccable/design-full.md (read a section when you need its detail)

## Landing exception

The landing (`/`, `/en/`) is light: cream, grass, coral, one color per story chapter (`src/landing.css`). The app stays night green.
