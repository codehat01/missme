# missme: design for v0.1

Status: approved and built. Date: 2026-12-22.

> Your UI misses you. Leave it alone and it gathers dust.

## What and why

`missme` is an npm package that makes neglected things in an app look neglected. A card nobody has touched for a week gets a thin layer of dust. After a month it has a cobweb, and after three months a spider. The user rubs it clean, and the app is told.

It should be fun enough to share as a five-second video, and useful enough to keep: old invoices, leads and tasks stand out without anyone reading dates.

## Goals

- Add it to an existing card in under a minute.
- The wipe feels good with a mouse and with a finger.
- The card keeps working under the dust: links and buttons can still be clicked and text can still be read.
- New looks can be added later without changing the core.

## Not in v0.1

- Ice (built in v0.2) and plant (built in v0.3).
- Vue, Svelte or Angular wrappers.
- Saving dates. The app owns its data and passes in `since`.
- Sound.

## What would make it a failure

- It blocks people from doing their work.
- It makes a page with many cards slow.
- The dust looks like a dirty screen or a rendering bug.

## Approaches

| Approach | Good | Bad |
|---|---|---|
| React only | Quickest to build | Shuts out everyone else |
| **Small plain JavaScript core with a thin React wrapper (chosen)** | Works anywhere, and React users still get a component | Slightly more work |
| Web component | Works in every framework | Awkward to use from React and with server rendering |

Approved by the owner on 2026-12-22.

## How people use it

React:

```jsx
import { MissMe } from "missme-ui/react";

<MissMe since={invoice.lastTouched} onClean={() => markChecked(invoice.id)}>
  <InvoiceCard invoice={invoice} />
</MissMe>
```

Plain JavaScript:

```js
import { missme } from "missme-ui";

const card = missme(element, { since: "2026-11-01", onClean: save });
card.update({ since: new Date() });
card.clean();
card.destroy();
```

| Option | Meaning | Default |
|---|---|---|
| `since` | When it was last touched: date, ISO string or timestamp | required |
| `onClean` | Called once when the user finishes cleaning | none |
| `stages` | Days until light dust, cobweb, old paper and spider | `[7, 30, 60, 90]` |
| `intensity` | `"subtle"` or `"full"`. Subtle is light dust only, with no web, paper or spider | `"full"` |
| `theme` | The look, passed as an imported object so unused themes are left out of the bundle | dust |
| `disabled` | Turns the effect off | `false` |

## How it behaves

- **Clicks pass through.** The dust layer never catches the pointer. The core listens on the card itself, so buttons and links underneath keep working.
- **Mouse:** moving over the card wipes it, with no button held.
- **Touch:** sideways rubbing wipes, and vertical swipes still scroll the page.
- **Keyboard and screen readers:** a "Dust off" button appears when focused. The canvas is hidden from screen readers.
- **Finishing:** when about 70% is wiped, the rest blows away, the card shines and `onClean` runs once.
- **After cleaning:** the card stays clean until `since` changes or the component is mounted again. If the app never saves the new date, the dust returns on reload.
- **Bad or future dates:** treated as clean, with a console warning in development for bad dates.
- **Reduced motion:** wiping works, but without particles, shine or a moving spider.
- **Readable text:** dust strength is capped. The demo's oldest card is too hard to read, and v0.1 must fix that.

## How it is built

- TypeScript, no runtime dependencies. React is an optional peer dependency (18 and newer).
- Canvas 2D, one canvas per dusty card, and one shared canvas for flying particles.
- Dust is drawn only when a card is near the screen and redrawn when its size changes.
- Safe with server rendering: nothing touches the page until it is mounted.
- Target size: under 8 KB gzipped, including dust.

### Themes

The core handles age, pointer movement, progress, accessibility and cleaning up. A theme handles only the look:

- `draw`: paint the card at a given age
- `wipe`: react to a rub from one point to another
- `finish`: play the clean moment

The theme interface stays marked experimental until ice is built on it, because one theme is not enough to prove it is right.

## How we know it works

- Unit tests for age, stages, bad dates and wipe progress.
- Browser tests in Chromium, Firefox and WebKit: mouse wipe, touch wipe, keyboard, a button clicked through the dust, reduced motion, and removal leaving nothing behind.
- A page with 100 dusty cards must stay smooth while scrolling and wiping.
- The packed package is installed into a fresh React + Vite app and used there before any release.

## Release

- License: MIT.
- The GitHub repository starts private.
- Nothing is published to npm until the owner says so. Publishing makes the code public.
- The README opens with a GIF of the wipe, and a live demo page follows.

## Left to the builder

Exact dust drawing, build tool, test runner and file layout.
