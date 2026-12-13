(function (root) {
  'use strict';
  const items = [{
      id: 'vase',
      type: 'target',
      question: 'What color was the vase?',
      correct: 'Blue',
      lure: 'Amber',
      options: ['Blue', 'Amber', 'White', 'Green']
    },
    {
      id: 'statue',
      type: 'target',
      question: 'Which animal did the statue depict?',
      correct: 'An owl',
      lure: 'A cat',
      options: ['An owl', 'A cat', 'A fox', 'An eagle']
    },
    {
      id: 'painting',
      type: 'target',
      question: 'What appeared in the sky of the large painting?',
      correct: 'A crescent moon',
      lure: 'A sun',
      options: ['A crescent moon', 'A sun', 'A full moon', 'A cloud']
    },
    {
      id: 'bench',
      type: 'target',
      question: 'What was lying on the bench?',
      correct: 'A brass key',
      lure: 'A book',
      options: ['A brass key', 'A book', 'A glove', 'A ticket']
    },
    {
      id: 'clock',
      type: 'control',
      question: 'What time did the clock show?',
      correct: '8:20',
      lure: null,
      options: ['8:20', '10:10', '3:30', '6:15']
    },
    {
      id: 'frames',
      type: 'control',
      question: 'How many framed pictures were on the wall?',
      correct: 'Two',
      lure: null,
      options: ['Two', 'One', 'Three', 'Four']
    },
    {
      id: 'rope',
      type: 'control',
      question: 'What color were the display ropes?',
      correct: 'Red',
      lure: null,
      options: ['Red', 'Blue', 'Black', 'Gold']
    },
    {
      id: 'plant',
      type: 'control',
      question: 'Where was the leafy plant?',
      correct: 'On the right',
      lure: null,
      options: ['On the right', 'On the left', 'In the center', 'There was no plant']
    }
  ];
  const statements = {
    accurate: 'I passed through the gallery just before closing. I remember a blue vase on the left pedestal. The statue in the middle was an owl. In the large painting, a crescent moon hung above the mountains. There was a brass key lying on the bench. I stayed only briefly before heading toward the exit.',
    misleading: 'I passed through the gallery just before closing. I remember an amber vase on the left pedestal. The statue in the middle was a cat. In the large painting, a sun hung above the mountains. There was a book lying on the bench. I stayed only briefly before heading toward the exit.',
    neutral: 'I passed through the gallery just before closing. I remember taking my time as I walked inside. The room in the museum was quiet. During my visit, I thought about returning to the museum again. I was already planning the rest of my evening. I stayed only briefly before heading toward the exit.'
  };

  function shuffle(values, random = Math.random) {
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function score(responses) {
    const targets = responses.filter(r => r.item_type === 'target');
    const controls = responses.filter(r => r.item_type === 'control');
    const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key]), 0);
    return {
      total: responses.length,
      correct: sum(responses, 'correct'),
      targetCorrect: sum(targets, 'correct'),
      controlCorrect: sum(controls, 'correct'),
      lures: sum(targets, 'lure_selected'),
      confidence: responses.length ? Math.round(sum(responses, 'confidence_pct') / responses.length) : 0
    };
  }
  const columns = ['study_version', 'session_id', 'started_at_utc', 'completed_at_utc', 'condition', 'question_number', 'item_id', 'item_type', 'question', 'option_order', 'selected_answer', 'correct_answer', 'lure_answer', 'correct', 'lure_selected', 'misleading_endorsement', 'confidence_pct', 'response_ms', 'observation_planned_ms', 'observation_actual_ms', 'witness_planned_ms', 'witness_actual_ms', 'hidden_events', 'hidden_ms', 'viewport_width', 'viewport_height'];

  function csv(sessions) {
    const cell = value => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
    const rows = sessions.flatMap(session => session.responses.map(response => ({
      ...session.meta,
      ...response
    })));
    return '\uFEFF' + [columns, ...rows.map(row => columns.map(key => row[key]))].map(row => row.map(cell).join(',')).join('\r\n');
  }
  root.MuseumStudy = {
    items,
    statements,
    shuffle,
    score,
    csv,
    columns,
    conditions: ['accurate', 'misleading', 'neutral'],
    version: '1.0.0'
  };
})(typeof window !== 'undefined' ? window : globalThis);