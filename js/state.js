/** Shared, mutable app state. Modules read and write `state.x` instead of importing live bindings. */

export const state = {
  readOnly: false,
  books: [],
  shelfName: 'My Bookshelf',
  editing: null,
  formId: '',
  pickColor: null,
  pickAccent: null,
  coverColor: null,
  coverAccent: null,
  pickCover: null,
  rating: 0,
  wpBg: 'cream',
  wpWeather: 'none',
  wpTime: 'day',
  live: null,
  decor: {
    notes: [],
    seed: 7,
    vase: {
      on: false,
      type: 'tulip',
      count: 7,
      style: 'ceramic',
    },
    window: {
      on: false,
    },
  },
  photos: {},
};
