author: Ishan Katoch
summary: Build an agent with Gemini that answers with a working interface instead of a paragraph, using the A2UI 1.0 protocol. Everything runs in your browser with a free Gemini API key.
id: a2ui-gemini-agenda
categories: AI, Web
tags: a2ui, gemini, generative-ui, agents
feedback link: https://github.com/ishan-1010/a2ui-codelab/issues
environments: Web
status: Published

# Build dynamic interfaces with Gemini and A2UI

## Overview
Duration: 2:00

Ask most AI apps "which sessions are on after lunch?" and you get a paragraph back. You read it, then you go somewhere else to do something about it.

In this codelab you build an agent that answers with an interface instead: a card for each session, and a button that does something when you press it. The agent is Gemini. The interface is described in **A2UI** (Agent-to-User Interface), an open protocol from Google. The agent sends a JSON description made only of components the app allows, and the app draws it with its own components. The agent never sends HTML or code.

![The finished lab: Gemini's answer as session cards, with the event log below](img/finished.png)

### What you'll build

A helpdesk agent for the MeghManthan 2026 agenda. You ask it a question, it answers with session cards, and when you press **Remind me** the click goes back to the agent, which answers with a new card.

### What you'll learn

* What an A2UI message looks like and how a renderer turns it into UI
* How to keep data separate from layout with data binding
* How Gemini writes A2UI, and how its reply is checked before anything is drawn
* How a button click travels back to the agent

### What you'll need

* A laptop with a recent Chrome, Edge, Firefox or Safari
* A personal Google account, for a free Gemini API key
* Nothing to install. No Google Cloud project and no billing.

Positive
: No laptop? Open the lab on your phone. You can follow every step except the JSON editing, and recorded answers stand in for Gemini.

In the workshop you'll do steps 1 to 9. Step 10 is optional, for later.

This codelab uses Gemini, but A2UI itself works with any model, or with no model at all.

This is a community codelab written for MeghManthan 2026 by GDG Cloud New Delhi. It is not an official Google codelab.

## Get a Gemini API key
Duration: 3:00

The lab calls Gemini straight from your browser, so you need your own key. The free tier is enough for this codelab, within its per-minute and per-day limits.

1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with a personal Google account.
2. Click **Create API key**. If AI Studio asks you to choose a project, let it create one for you.
3. Copy the key. It starts with `AIza`.

Negative
: Treat the key like a password. Don't paste it into chats, slides or a public repository. If it leaks, delete it in AI Studio and create a new one.

Negative
: College and work accounts managed by Google Workspace sometimes have AI Studio turned off. If you see an access error, use a personal Gmail account.

## Open the lab
Duration: 2:00

<button>[Open the A2UI Lab](../lab/)</button>

The lab is one page with four areas, and a blue bar on top that shows the task for the codelab step you're on. Use **Next step** in that bar as you go.

* **Left:** the tabs you edit. **Messages** holds the A2UI JSON. **Instructions** and **Data** are what you tell the agent. **System prompt** shows everything Gemini receives.
* **Top right, What the user sees:** the renderer draws the messages here, using the official A2UI React renderer.
* **Bottom right, Event log:** every question, answer and click, with the JSON behind it.
* **Bottom, the ask bar:** where you talk to the agent.

![The lab when it first opens, with the starter card](img/lab.png)

### Add your key

1. Click the **No key** chip at the top right.
2. Paste your key and click **Check key**. You should see **Key works.**
3. Click **Save**. The chip turns green and says **Gemini key saved**.

Positive
: The key is stored only in your browser's local storage. The page sends it to Google's Gemini API, which needs it to answer, and nowhere else. The page's code is public on GitHub.

Negative
: A key in the browser is fine for learning. In a real product, keep the key on a server and call Gemini from there.

## Read your first A2UI message
Duration: 5:00

Look at the **Messages** tab. It holds a list of two A2UI messages, and the card on the right is drawn from them.

#### Messages

```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "main",
      "catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "main",
      "components": [
        {"id": "root", "component": "Card", "child": "session"},
        {"id": "session", "component": "Column", "children": ["time", "title", "remind"]},
        {"id": "time", "component": "Text", "text": "13:50 to 14:40", "variant": "caption"},
        {"id": "title", "component": "Text", "text": "Building Dynamic Interfaces with Gemini and A2UI"},
        {"id": "remind", "component": "Button", "child": "remind_label",
         "action": {"event": {"name": "remind_me", "context": {"title": "Building Dynamic Interfaces with Gemini and A2UI"}}}},
        {"id": "remind_label", "component": "Text", "text": "Remind me"}
      ]
    }
  }
]
```

Three ideas cover almost everything here.

**A surface is a place to draw.** `createSurface` opens one called `main` and says which component catalog it uses. The basic catalog has 18 components, such as `Text`, `Card`, `Column`, `Row`, `List`, `Button`, `TextField` and `Slider`. A renderer draws only components from the catalog it was given.

**Components are a flat list, not a tree.** Each component has an `id`. Parents point to children by id: the `Card` has one `child`, the `Column` has a list of `children`. Exactly one component must have the id `root`. A flat list is easy for a model to write and easy to stream, because a renderer can start drawing before the whole list arrives.

**Buttons carry actions, not code.** The button doesn't run anything. When it's pressed, the renderer sends an `action` named `remind_me`, with the `context` you see, back to the agent. You'll watch that happen in step 8.

| id | What you see |
| --- | --- |
| `root` | The white card |
| `session` | The column that stacks the three lines |
| `time` | "13:50 to 14:40" in small grey text |
| `title` | The session title |
| `remind` and `remind_label` | The **Remind me** button and its label |

## Change the screen by hand
Duration: 6:00

Edit the JSON in the **Messages** tab. The card updates as you type. The green bar under the editor means the messages are valid A2UI 1.0.

1. Change the `text` of `title` to any title you like.
2. Add a speaker line. Add this component to the `components` list:

```json
{"id": "speaker", "component": "Text", "text": "Ishan Katoch", "variant": "caption"}
```

3. A new component appears only when a parent lists it. Add `"speaker"` to the `children` of `session`, after `"title"`.
4. Make the button stand out. Add `"variant": "primary"` to the `remind` component.

### Break it on purpose

Change `"component": "Text"` on the `speaker` line to `"component": "Txt"`.

The speaker line disappears, and the bar turns red:

![The validator explains why the component is missing](img/error.png)

The renderer skipped a component it didn't recognise, without complaint. The red message comes from a separate check: the lab runs the A2UI agent SDK's validator on the messages before rendering them. These are two layers. The renderer only draws components from its catalog, and the validator tells you exactly what was wrong so it can be fixed. Change it back to `Text`.

This limits what the agent can *describe*. It doesn't decide what your app is allowed to *do*. When a button sends an action, your app still has to check it, just as it would check any request from a user.

Positive
: Stuck? Pick **Step 5: Edited card** from **Load a checkpoint** above the preview.

## Separate data from layout
Duration: 5:00

Writing every title into the components gets painful when the agent has ten sessions to show. A2UI lets you describe the layout once and bind it to data.

Pick **Step 6: List from data** from **Load a checkpoint**. Read the new messages:

#### Messages (the parts that changed)

```json
{"id": "heading", "component": "Text", "text": {"@path": "/heading"}},
{"id": "sessions", "component": "List", "children": {"componentId": "session_card", "path": "/sessions"}},
{"id": "session_card", "component": "Card", "child": "session"},
{"id": "time", "component": "Text", "text": {"@path": "time"}, "variant": "caption"},
{"id": "title", "component": "Text", "text": {"@path": "title"}},
{"id": "speaker", "component": "Text", "text": {"@path": "speaker"}, "variant": "caption"}
```

```json
{
  "version": "1.0",
  "updateDataModel": {
    "surfaceId": "main",
    "path": "/",
    "value": {
      "heading": "After lunch",
      "sessions": [
        {"time": "13:20 to 13:50", "title": "From Vibes to Verifiable: Secure LLM applications through evaluation", "speaker": "Shishir Srivastav"},
        {"time": "13:50 to 14:40", "title": "Workshop: Building Dynamic Interfaces with Gemini and A2UI", "speaker": "Ishan Katoch"}
      ]
    }
  }
}
```

* `updateDataModel` puts data on the surface. It doesn't draw anything by itself.
* `{"@path": "/heading"}` reads a value from the data. A path that starts with `/` starts from the top of the data.
* The `List` has a **template** instead of a list of children: draw `session_card` once for each item in `/sessions`.
* Inside the template, `{"@path": "title"}` has no leading `/`, so it reads `title` from the current item.

Add a third session to `sessions`, for example `{"time": "14:45 to 14:55", "title": "Ending Keynote", "speaker": ""}`. A new card appears, and you didn't touch a single component.

![A list drawn from data](img/list.png)

## Let Gemini write the interface
Duration: 6:00

So far you wrote A2UI yourself. Now the agent writes it.

1. In the ask bar, keep the question **Which sessions are on after lunch?** and click **Ask the agent**.
2. After a few seconds, the preview shows session cards and the **Messages** tab shows the JSON Gemini wrote.

![Gemini's answer, drawn by the renderer](img/gemini.png)

Open the **System prompt** tab to see what made that possible. Gemini receives three parts:

1. **Your instructions**, from the **Instructions** tab.
2. **Your data**, from the **Data** tab. Here, the event agenda.
3. **A long A2UI section written by the A2UI agent SDK** from the component catalog: the message schema, every component and its properties, and worked examples. In this lab that adds up to about 11,000 tokens per question. That's how this lab builds its prompt, not something A2UI requires: a smaller catalog makes a smaller prompt.

When Gemini replies, the same SDK pulls the A2UI out of the reply and checks it before the renderer sees it. If the check fails, the lab sends the error back to Gemini and asks once more, the same way Google's sample agents do. You may see this in the event log: an **Error** entry such as `weight: Expected number, received string`, followed by an **Agent** entry with a fixed answer.

Negative
: Free keys have per-minute limits, and popular models are sometimes busy. If a model answers with 503 or 429, or hasn't answered in 45 seconds, the lab tries the next model on its own and says so in the event log. If every model is busy, open the key dialog and turn on **Use recorded answers**. You can then finish the codelab with answers Gemini gave earlier.

### Try more questions

* What is on before lunch?
* Which talks are about agents?
* Show me the workshop as a card with a short summary.

## Close the loop with a click
Duration: 5:00

Ask **Which sessions are on after lunch?** again if the cards are gone. Then press **Remind me** on any card.

Two things happen, and the event log shows both:

1. A **Renderer** entry: *The user clicked "remind_me"*. Click **Show JSON** to see what the renderer sent:

```json
{
  "version": "1.0",
  "action": {
    "name": "remind_me",
    "surfaceId": "after_lunch_sessions",
    "sourceComponentId": "session2_button",
    "timestamp": "2026-12-05T08:31:12.000Z",
    "context": {"title": "Workshop: Building Dynamic Interfaces with Gemini and A2UI"}
  }
}
```

2. The lab sends that action to Gemini as the next turn, and an **Agent** entry follows with a confirmation card.

![After the click, the agent answers with a confirmation card](img/loop.png)

The action carries the button's `name` and its `context`, which Gemini filled with the session title when it drew the card. The agent doesn't need to remember which card was where. In a real app, the agent would save the reminder at this point and then answer with UI.

Your field names will differ from the example above, because Gemini picks the ids and the surface name.

## Make it yours
Duration: 8:00

Now you build your own agent. Everyone gets the same brief, so you can compare results at the end.

### The brief: your college canteen

Build an agent that shows today's menu. Each dish needs a price, whether it is vegetarian, and a **Vote** button. The button sends an action named `vote` with the dish name. When someone votes, the agent answers with a card that thanks them and names the dish.

### The rules

* Change only the **Instructions** and **Data** tabs.
* Don't edit the JSON by hand this time. Let Gemini write it.
* It only counts if the **Vote** button works: press it and check the event log.

1. Open the **Data** tab and replace the agenda with this:

#### Data

```
Lunch today: Rajma chawal 60, Paneer butter masala with roti 90, Chicken curry with rice 110, Curd 20.
```

2. Open the **Instructions** tab and replace the text with this:

#### Instructions

```
You are the canteen agent for a college hostel.
Answer with an A2UI UI, not only text.
Show today's menu as a List of Cards with the dish name, price and whether it is vegetarian.
Give each dish a Button labelled "Vote". Its action is an event named "vote" whose context is {"dish": <the dish name>}.
When you receive a "vote" action, answer with a Card that thanks the user and names the dish.
```

3. Ask **What's for lunch today?** and press **Vote** on a dish.

![The canteen menu that Gemini drew from the brief](img/canteen.png)

4. Now make it yours: change the dishes, the prices or the screen. Add a `Slider` for spice level, or a `ChoicePicker` for portion size.

At the end, three builds go on the big screen: best UI, best interaction and best idea.

Positive
: Clear instructions get better UI. Say which components to use, what each button's action is called, and what to show after each action.

Negative
: Recorded answers only cover the agenda example. For this step you need a working Gemini key.

### More ideas for later

* An event page for your college club, with a register button
* A quiz with four `ChoicePicker` options and a **Check answer** button
* A study planner that shows your exams as cards, sorted by date
* A campus helpdesk, where a lost ID card gets a replacement form and a hostel problem gets a maintenance request

To try the campus helpdesk, paste these two blocks into the **Data** and **Instructions** tabs, then ask **I lost my ID card**, **The fan in my hostel room is not working** or just **I need help**.

#### Data

```
Helpdesk services: ID card replacement, hostel maintenance.
```

#### Instructions

```
You are a campus helpdesk agent.
Answer with an A2UI UI, not only text. Keep text short.
If a student lost their ID card, show a replacement form with a TextField for name, a TextField for roll number and a Button labelled "Submit". Its action is an event named "replace_id" whose context holds the name and roll number.
If a student has a hostel problem, show a maintenance form with a ChoicePicker for the type of problem, a TextField for details and a Button labelled "Send request". Its action is an event named "maintenance" whose context holds the type and details.
If the request is unclear, show a Card that asks what they need, with one Button for each thing you can help with.
When you receive an action named "replace_id" or "maintenance", answer with a confirmation Card that repeats what was sent.
```

When you're happy with it, take a screenshot of your screen and your event log. Share it with the line "I built an AI agent that generates its own interface with A2UI".

## Take it further (optional)
Duration: 3:00

This step is for after the workshop.

### Run the same agent outside the browser

The lab's agent is about 40 lines. The same code runs in Node.js with two packages:

```bash
npm install @a2ui/agent@0.2.1 @google/genai
```

#### agent.mjs

```javascript
import fs from 'node:fs';
import {A2uiGenerator, CatalogConfig, DirectJsonFormatFactory, InMemoryCatalogProvider} from '@a2ui/agent';
import {GoogleGenAI} from '@google/genai';

// The basic catalog JSON is in the A2UI repository at catalogs/basic/v1/catalog.json.
const catalog = new InMemoryCatalogProvider(JSON.parse(fs.readFileSync('catalog.json'))).load();
const a2ui = new A2uiGenerator([new CatalogConfig(catalog)])
  .createProcessor({supportedCatalogIds: [catalog.id]}, new DirectJsonFormatFactory());

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
const res = await ai.models.generateContent({
  model: 'gemini-3.5-flash-lite',
  contents: 'Which sessions are on after lunch?',
  config: {systemInstruction: 'You are an event helpdesk agent. Agenda: ...\n\n' + a2ui.promptSnippet},
});

for (const part of a2ui.parseResponse(res.text)) {
  console.log(part.type === 'text' ? part.text : JSON.stringify(part.a2ui, null, 2));
}
```

### Draw it on other platforms

The same A2UI 1.0 messages can be drawn by the official renderers for React, Angular and Lit on the web, and Flutter on mobile, web and desktop. Renderers for SwiftUI on iOS and Jetpack Compose on Android exist too, on protocol 0.9.1 for now. Each one uses the app's own components, so the same answer looks native in each app.

### Connect it to a real agent

In this lab, the browser is both the agent and the renderer. In a real product the agent runs on a server, and A2UI messages travel over a transport such as A2A, AG-UI or MCP.

## Congratulations
Duration: 0:00

You built an agent that answers with an interface, and you followed a click from the screen back to the agent.

### What we've covered

* Writing A2UI 1.0 messages by hand: surfaces, flat component lists and actions
* Binding components to data with `updateDataModel`, `@path` and list templates
* Letting Gemini write A2UI, with the agent SDK checking every reply
* Sending a user's click back to the agent as an `action`

### Learn more

* [A2UI documentation](https://a2ui.org)
* [A2UI 1.0 specification](https://a2ui.org/specification/v1.0-a2ui/)
* [A2UI on GitHub](https://github.com/a2ui-project/a2ui)
* [A2UI 1.0 launch post on the Google Developers Blog](https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)
* [Gemini API documentation](https://ai.google.dev/gemini-api/docs)

This codelab was written by Ishan Katoch for MeghManthan 2026, GDG Cloud New Delhi, 5 December 2026. It is a community codelab, not an official Google codelab.
