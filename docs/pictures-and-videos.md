# Pictures and videos

Each new lesson and each answer to a question comes with a short list of things worth seeing. Each item names one specific thing ("conditional truth table", not "logic") and says what seeing it would make clear.

PRISM then:

1. **Searches for each one by name.** Pictures come from the figures in matching Wikipedia articles, with the captions their editors wrote, then Wikimedia Commons, then Openverse if there are too few. Videos come from YouTube, then Commons.
2. **Ranks what it finds.** The words searched for must appear in the title, caption or description. Icons, flags, tiny files, pictures that aren't free to reuse and reaction videos are dropped. A known channel gets a small bonus, but only if the video is about the right thing.
3. **Makes one short AI call** to keep up to 3 pictures and 2 videos (1 and 1 for a question), or none. It says where each picture belongs and what to look for in it.

The AI judges from titles, captions and descriptions. It doesn't see the picture or watch the video.

- **Not useful** removes something for good. **Look for different ones** searches again with other names (2 calls).
- Lessons written before 4.5.0 have a **Find pictures and videos** button (2 calls).
- If the AI check fails, only results that mention every word searched for are shown, marked as matched by title only.
- Turn the automatic search off in Settings, under Sources.
- A YouTube key makes video search much more reliable. Without one, PRISM reads YouTube's public results page, which can change or be blocked.
- YouTube videos open in YouTube when PRISM is the Android app or a file on your computer, because YouTube won't play inside those.

Wikimedia only serves pictures at set widths. An older saved picture that asks for another width is loaded again at the nearest one it serves.

## Lectures to watch

Under each lesson, **Lectures on YouTube** searches when you ask. It makes no AI calls.

- **Lectures** are over 20 minutes, **Short** ones are 3 to 20, and **Series** are playlists and courses. Each uses YouTube's own filter.
- It starts from one idea in the lesson. The others are one tap away, or type your own words.
- For whole lectures it searches your words and the course's subject together, because a narrow search alone finds obscure ones.
- Results that aren't about the topic are dropped. The rest are ranked by how well they match, known channels, views and YouTube's own order.
- **Keep with this lesson** saves a video or series to the lesson, and syncs with it.
- The app reads YouTube's public results page, declining optional cookies. If YouTube changes that page or doesn't answer, there's a link to the same search. A free YouTube key makes it steadier. In a browser it needs the key or the page reader.

Code: `src/js/core/watch.js`, `src/js/features/guided/watch.js`. Tests: `tests/watch-and-bites.js`, `tests/unit/watch.test.js`.

## Saving

- **Save** puts a picture or video in Library, with where it came from, its licence and your own note.
- A saved picture keeps a copy on the device, so it shows offline. In a few days review asks what it shows, with its description hidden. You can switch that off for any picture.
- A saved video asks nothing unless you write a note on it and switch the question on.
- **Save to device** gives you the picture as a file.
- Tap a picture to look closer, write a note, or ask about it (1 call). The AI only has its title and caption, and says so if the answer needs more.
- **Find the parts that matter** reads a video's captions and lists the moments worth watching for this lesson (1 call). It needs captions PRISM can read.
- **Add your own** takes a YouTube link, a link to a picture, or a picture from your device, beside the section you choose.
- Details and notes sync. Picture files don't, so a picture from your own device shows only where you added it.

Code: `src/js/core/see-it.js`, `src/js/prompts/see.js`, `src/js/features/sources/see.js`, `src/js/features/sources/visuals.js`. `src/js/features/library/media.js`. Tests: `tests/saved-media.js`, `tests/see-it.js`, `tests/unit/see-it.test.js`, `tests/visual-search.js`.
