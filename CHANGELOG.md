# Changelog

## 0.3.2

- Quick clicks and rubbing with the mouse button held no longer select the text on the card.

## 0.3.1

- Flying particles are drawn only where they are, not across the whole screen. Rubbing is smoother in Safari.

## 0.3.0

- New `plant` look: a potted plant wilts when ignored. Rub or tap to water it until it flowers.
- New `rub: "press"` option, so only a deliberate rub counts with a mouse.
- The keyboard and screen reader button now says how long the element was left alone. `label` can be a function for other languages.
- Dragging across ice no longer counts as a tap.

## 0.2.0

- New `ice` look: frost creeps in from the edges, and three taps shatter it. Rubbing melts it.
- Half-cleaned elements get dirty again four seconds after the person leaves, so small mouse passes no longer add up to an accidental clean.
- Themes can react to taps and play their own ending.

## 0.1.0

First version: dust, cobweb, old paper and spider, with a plain JavaScript core and a React component.
