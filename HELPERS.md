# Helper sheet: A2UI workshop, MeghManthan 2026

Thanks for helping. The session is Sat 5 Dec, 13:50 to 14:40. Attendees follow the codelab at
**https://ishan-1010.github.io/a2ui-codelab/** and work in the lab at **https://ishan-1010.github.io/a2ui-codelab/lab/**.

Please do the codelab once before the event (about 30 minutes). Then you will recognise every screen.

## Where to stand

Spread out by row, don't stand together. Suggested split:

* **Phones and no-laptop people:** one helper. Turn on recorded answers for them (key chip > Use recorded answers > Save) and have them follow the presenter's screen.
* **Key and account problems:** one helper, mostly in the first 10 minutes.
* **Lab errors (red bar, nothing happens):** everyone else, by rows.

## What attendees need

* A browser and a free Gemini API key from https://aistudio.google.com/apikey (button: **Create API key**), made with a personal Gmail.
* Nothing to install. No Google Cloud project, no billing.
* No laptop? The lab works on a phone. Turn on recorded answers (see below).

## Fixes for what will go wrong

| What they see | Fix |
| --- | --- |
| AI Studio says access is not available, or the page does not load | They are on a college or work account. Switch to a personal Gmail in the account menu. |
| Key dialog: "That did not work: API key not valid" | The key was copied with a space or cut short. Copy it again with the copy button in AI Studio. |
| Event log: "is busy or over its free quota right now. Trying the next model." | Nothing to do. The lab tries the next model by itself. |
| Event log: "has not answered in 45 seconds. Trying the next model." | Wait. The lab moves to the next model by itself. If it ends in "Gemini is taking too long to answer", turn on recorded answers. |
| Event log: "Every model is busy or out of free quota right now." | Key chip at the top right > tick **Use recorded answers** > Save. Every step still works. |
| Event log: "Could not reach Gemini" | The connection dropped or the network blocks Gemini. Ask once more. If it repeats, try a phone hotspot, or key chip > tick **Use recorded answers** > Save. |
| Event log: "no new screen, so your last one is still showing" | Gemini answered in words only. Ask again, or add to the instructions: always answer with a new Card. |
| Red bar under the editor: "This is not valid JSON yet" | A missing comma, bracket or quote near where they last typed. Undo (Ctrl/Cmd+Z) is fastest. |
| Red bar: "Unknown component type 'Txt'" | Expected in step 5. Change it back to `Text`. |
| Red bar: "references non-existent component" | They listed a child id in `children` that has no component with that id, or misspelled it. |
| The card did not change after editing | The JSON is invalid (red bar), so the last good version is still drawn. Fix the red bar first. |
| They are lost or far behind | **Load a checkpoint** above the preview: Step 4, 5 or 6. The blue bar on top shows the task for each codelab step. |
| Recorded mode, and they changed Instructions or Data | Expected: recorded answers only cover the agenda example. For the canteen challenge (step 9) they need a key, or pair up with a neighbour who has one. |
| Event log: "Gemini's A2UI did not pass the check ... Asking it to fix that once." | Normal. Gemini sometimes writes `"weight": "1"` instead of `1`. The lab retries once. |
| Nothing at all happens on Ask | Check the key chip. Red "No key" means no key is saved: without a key the lab answers with recorded answers and says so in the log. |
| Icons show as words like "check" | The icon font did not load (network). Harmless. |

## Things to point out when you help

* The **Event log** shows every question, answer and click, with **Show JSON** for the details.
* The **System prompt** tab shows everything Gemini receives.
* The key is stored only in their browser. Nobody else sees it.

Questions during the session: raise a hand to Ishan. After: https://github.com/ishan-1010/a2ui-codelab/issues
