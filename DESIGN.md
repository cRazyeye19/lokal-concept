# The Lokal, Side A / Side B

Unofficial portfolio concept. Keep that label visible on every page.

## The idea
The site is a record. Side A is day (coffee, kitchen). Side B is night (bar). Turning the A in the name turns everything, because the real sign hangs its A upside down.

## Rules
- Anything on the wall turns with the record. The sign stays put, except for the A.
- Color means time: `side-a` is day, `side-b` is night. Do not mix them on one side.
- Large flat color, black, and shards only. No cards, shadows, gradients, or rounded boxes.
- Copy is dry, short, and spoken. No slogans that would fit another restaurant.
- Shards are the only decoration. They move only when the record turns or one picture becomes the next.
- Values live in `theme.css`. Shard colors live in `art/build-art.mjs`.

## Scrolling
- The opening screen (record, face, and sign) scrolls away as one piece. Nothing slides over the face, and the sign never moves on its own.
- In the menu, pictures form a chain of five dishes. The record never leaves its place: the last dish stays on it while the back cover slides over. Shards of one always become shards of the next. Never cut, fade, or restart.
- Scrolling drives the motion, and it always settles on a whole picture.
- Redraw a single piece with `node art/build-art.mjs a` (or a dish name).

## The track list
- One dish per track. The needle, the lit ring, and the bold name always agree.
- Food is drawn in shards (`art/dishes.mjs`), never stock photos.
- No invented prices. Anything unconfirmed is called a placeholder on the page.
- Use standard cursors unless a custom one is visible on every background.

## The back cover
- The week is drawn to scale: 7 AM to midnight is the full width. If a closing time changes, edit that day in `index.html` (`--close` and the words beside it), and the bars and sentences follow.
- This is the only place both side colors meet, split at sundown.
- Today is the large row, and the needle sits at the current time in Mati. Test other times with `?at=5,20.5` (Friday, 8:30 PM).
- Hours stay labeled unconfirmed, and no phone number appears, until the restaurant agrees.

## Do not use
Photos, logos, or murals from the restaurant without permission, or the names and faces of real musicians.
