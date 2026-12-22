# missme

**Your UI misses you. Leave it alone and it gathers dust.**

Wrap a card in `missme` and tell it when somebody last touched it. After a week it gets dusty. After a month it grows a cobweb. After three months a spider moves in. Rub it with a mouse or finger and it comes back clean, and your app is told.

Good for unpaid invoices, forgotten leads, stale tasks and anything else that should not be ignored.

- No dependencies, under 8 KB gzipped with both looks
- Works with plain JavaScript or React
- Buttons and links under the dust keep working
- Mouse, touch and keyboard, with reduced motion respected

## Install

```sh
npm install missme
```

## React

```jsx
import { MissMe } from "missme/react";

<MissMe since={invoice.lastTouched} onClean={() => markChecked(invoice.id)}>
  <InvoiceCard invoice={invoice} />
</MissMe>
```

`MissMe` renders a `div` and passes on `className`, `style`, `ref` and other `div` props.

## Plain JavaScript

```js
import { missme } from "missme";

const card = missme(document.querySelector("#invoice"), {
  since: "2026-11-01",
  onClean: () => save()
});

card.update({ since: new Date() });
card.clean();
card.destroy();
```

`clean()` plays the clean moment without calling `onClean`.

## Ice

```jsx
import { ice } from "missme";
import { MissMe } from "missme/react";

<MissMe since={project.lastOpened} theme={ice} onClean={reopen}>
  <ProjectCard project={project} />
</MissMe>
```

Old cards freeze over. Three taps shatter the ice, and rubbing melts it.

## Save the date

`missme` does not store anything. When `onClean` runs, save the new date in your app and pass it back as `since`. If you don't, the dust returns on the next page load.

## Options

| Option | What it does | Default |
|---|---|---|
| `since` | When it was last touched: a `Date`, a date string or milliseconds. Empty means clean | required |
| `onClean` | Runs once when a person finishes cleaning | none |
| `stages` | Days until dust, cobweb, old paper and spider | `[7, 30, 60, 90]` |
| `intensity` | `"full"`, or `"subtle"` for light dust only | `"full"` |
| `label` | Text of the button that keyboard and screen reader users get | `"Dust off"` |
| `disabled` | Turns the effect off | `false` |
| `theme` | `dust`, `ice` or your own | `dust` |

## Good to know

- Use it on elements that can hold a `div`, such as cards and list items. It does not suit `<img>`, `<input>` or `<tr>`.
- While dusty, the element gets `position: relative` if it had no position, and `touch-action: pan-y` so sideways rubbing works on phones.
- If someone cleans only part of it and leaves, the dirt settles back after four seconds.
- Tapping a button on a frozen card still presses the button.
- Dust and ice are hidden when the page is printed.
- The package ships as ES modules.

## Your own theme

A theme draws the dirt and reacts to rubbing. `missme` handles age, input, progress and cleanup.

```js
const snow = {
  draw(ctx, { width, height, level }) {
    ctx.fillStyle = `rgba(255, 255, 255, ${level * 0.4})`;
    ctx.fillRect(0, 0, width, height);
  },
  wipe(ctx, { from, to, radius }) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  },
  speck: () => "#fff"
};
```

Themes can also have `tap`, `finish` and `dress`. See `src/ice.ts` and `src/dust.ts` for working examples.

The theme format may change before 1.0.

## Development

```sh
npm install
npm run demo
npm test
npx playwright install
npm run test:browser
```

## License

MIT
