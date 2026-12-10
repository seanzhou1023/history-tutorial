/*
 * catalog.js — curriculum structure: Chapters -> Lessons.
 *
 * To add a lesson:
 *   1. Create lessons/ch<NN-chapter>/<NN-lesson>/ with lesson.js plus one
 *      i18n.<lang>.js per language.
 *   2. Add its entry under the corresponding chapter below (with `dir` and
 *      `pages`, and without `soon: true`). Add `practice: true` when the lesson
 *      has Extra practice generators.
 *   3. Add its title & description to js/i18n/ui.<lang>.js under `catalog.<key>`.
 *   4. Optional: a class-notes worksheet quiz in notes.js (HT.registerNotes) and
 *      `notes: true` on the entry (route #/lesson/<id>/notes).
 */
(function () {
  'use strict';
  var HT = window.HT;

  HT.lessons = {};
  HT.registerLesson = function (lesson) { HT.lessons[String(lesson.id)] = lesson; };
  HT.notes = {};
  HT.registerNotes = function (id, notes) { HT.notes[String(id)] = notes; };

  var ALIASES = { 'babylon': '1-3' };

  HT.chapters = [
    {
      id: 1,
      key: 'ch1',
      accent: '#d9532f',
      lessons: [
        { id: '1-1', code: '1.1', key: 'l1_1', soon: true },
        { id: '1-2', code: '1.2', key: 'l1_2', soon: true },
        { id: '1-3', code: '1.3', key: 'l1_3', dir: 'lessons/ch01-mesopotamia/03-babylon/', pages: 13, practice: true, notes: true },
        { id: '1-4', code: '1.4', key: 'l1_4', soon: true }
      ]
    },
    {
      id: 2,
      key: 'ch2',
      accent: '#e07a24',
      soon: true,
      lessons: [
        { id: '2-1', code: '2.1', key: 'l2_1', soon: true },
        { id: '2-2', code: '2.2', key: 'l2_2', soon: true },
        { id: '2-3', code: '2.3', key: 'l2_3', soon: true },
        { id: '2-4', code: '2.4', key: 'l2_4', soon: true }
      ]
    },
    {
      id: 3,
      key: 'ch3',
      accent: '#2563eb',
      soon: true,
      lessons: [
        { id: '3-1', code: '3.1', key: 'l3_1', soon: true },
        { id: '3-2', code: '3.2', key: 'l3_2', soon: true },
        { id: '3-3', code: '3.3', key: 'l3_3', soon: true },
        { id: '3-4', code: '3.4', key: 'l3_4', soon: true }
      ]
    },
    {
      id: 4,
      key: 'ch4',
      accent: '#1e9e5a',
      soon: true,
      lessons: [
        { id: '4-1', code: '4.1', key: 'l4_1', soon: true },
        { id: '4-2', code: '4.2', key: 'l4_2', soon: true },
        { id: '4-3', code: '4.3', key: 'l4_3', soon: true },
        { id: '4-4', code: '4.4', key: 'l4_4', soon: true }
      ]
    }
  ];

  HT.catalog = [];
  HT.chapters.forEach(function (ch) {
    ch.lessons.forEach(function (l) {
      l.chapter = ch;
      HT.catalog.push(l);
    });
  });

  HT.normalizeLessonId = function (raw) {
    var s = String(raw || '');
    return ALIASES[s] || s;
  };

  HT.findLesson = function (id, includeSoon) {
    var norm = HT.normalizeLessonId(id);
    return HT.catalog.filter(function (l) {
      return l.id === norm && (includeSoon || !l.soon);
    })[0] || null;
  };

  HT.firstActiveLesson = function () {
    return HT.catalog.filter(function (l) { return !l.soon; })[0] || HT.catalog[0];
  };
})();
