// Finished states for each codelab step, so anyone who falls behind can jump ahead.
const CATALOG = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';

const starter = [
  {version: '1.0', createSurface: {surfaceId: 'main', catalogId: CATALOG}},
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'main',
      components: [
        {id: 'root', component: 'Card', child: 'session'},
        {id: 'session', component: 'Column', children: ['time', 'title', 'remind']},
        {id: 'time', component: 'Text', text: '13:50 to 14:40', variant: 'caption'},
        {id: 'title', component: 'Text', text: 'Building Dynamic Interfaces with Gemini and A2UI'},
        {id: 'remind', component: 'Button', child: 'remind_label', action: {event: {name: 'remind_me', context: {title: 'Building Dynamic Interfaces with Gemini and A2UI'}}}},
        {id: 'remind_label', component: 'Text', text: 'Remind me'},
      ],
    },
  },
];

const edited = [
  starter[0],
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'main',
      components: [
        {id: 'root', component: 'Card', child: 'session'},
        {id: 'session', component: 'Column', children: ['time', 'title', 'speaker', 'remind']},
        {id: 'time', component: 'Text', text: '13:50 to 14:40', variant: 'caption'},
        {id: 'title', component: 'Text', text: 'Building Dynamic Interfaces with Gemini and A2UI'},
        {id: 'speaker', component: 'Text', text: 'Ishan Katoch', variant: 'caption'},
        {id: 'remind', component: 'Button', child: 'remind_label', variant: 'primary', action: {event: {name: 'remind_me', context: {title: 'Building Dynamic Interfaces with Gemini and A2UI'}}}},
        {id: 'remind_label', component: 'Text', text: 'Remind me'},
      ],
    },
  },
];

const bound = [
  starter[0],
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'main',
      components: [
        {id: 'root', component: 'Column', children: ['heading', 'sessions']},
        {id: 'heading', component: 'Text', text: {'@path': '/heading'}},
        {id: 'sessions', component: 'List', children: {componentId: 'session_card', path: '/sessions'}},
        {id: 'session_card', component: 'Card', child: 'session'},
        {id: 'session', component: 'Column', children: ['time', 'title', 'speaker']},
        {id: 'time', component: 'Text', text: {'@path': 'time'}, variant: 'caption'},
        {id: 'title', component: 'Text', text: {'@path': 'title'}},
        {id: 'speaker', component: 'Text', text: {'@path': 'speaker'}, variant: 'caption'},
      ],
    },
  },
  {
    version: '1.0',
    updateDataModel: {
      surfaceId: 'main',
      path: '/',
      value: {
        heading: 'After lunch',
        sessions: [
          {time: '13:20 to 13:50', title: 'From Vibes to Verifiable: Secure LLM applications through evaluation', speaker: 'Shishir Srivastav'},
          {time: '13:50 to 14:40', title: 'Workshop: Building Dynamic Interfaces with Gemini and A2UI', speaker: 'Ishan Katoch'},
        ],
      },
    },
  },
];

export const CHECKPOINTS = {
  starter: {label: 'Step 4: Starter card', messages: starter},
  edited: {label: 'Step 5: Edited card', messages: edited},
  bound: {label: 'Step 6: List from data', messages: bound},
};
