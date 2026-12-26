// Generated from the bundled Pixel Book library. See scripts/import-portable-library.cjs.
export const PORTABLE_LIBRARY_BOOKS = Object.freeze([
  {
    "id": "dracula",
    "title": "Dracula",
    "author": "Bram Stoker",
    "itemId": "library-book-dracula",
    "shelf": "gothic",
    "motif": "bat",
    "coverColor": "#9b382d",
    "pageCount": 509,
    "description": "A strange count, a distant castle and the terror that follows a traveller home."
  },
  {
    "id": "frankenstein",
    "title": "Frankenstein",
    "author": "Mary Shelley",
    "itemId": "library-book-frankenstein",
    "shelf": "gothic",
    "motif": "lightning",
    "coverColor": "#31594c",
    "pageCount": 268,
    "description": "A scientist creates life, and must face what his creation teaches him about humanity."
  },
  {
    "id": "dorian-gray",
    "title": "The Picture of Dorian Gray",
    "author": "Oscar Wilde",
    "itemId": "library-book-dorian-gray",
    "shelf": "gothic",
    "motif": "mirror",
    "coverColor": "#533761",
    "pageCount": 138,
    "description": "A beautiful young man hides the cost of his choices in a mysterious portrait."
  },
  {
    "id": "peter-pan",
    "title": "Peter Pan (Peter and Wendy)",
    "author": "J. M. Barrie",
    "itemId": "library-book-peter-pan",
    "shelf": "wonder",
    "motif": "star",
    "coverColor": "#326853",
    "pageCount": 100,
    "description": "Fly to Neverland with Wendy, Peter and a company of extraordinary children."
  },
  {
    "id": "divine-comedy",
    "title": "The Divine Comedy",
    "author": "Dante Alighieri",
    "itemId": "library-book-divine-comedy",
    "shelf": "poetry",
    "motif": "laurel",
    "coverColor": "#8c492e",
    "pageCount": 410,
    "description": "A journey through Inferno, Purgatory and Paradise in Longfellow’s English translation."
  },
  {
    "id": "time-machine",
    "title": "The Time Machine",
    "author": "H. G. Wells",
    "itemId": "library-book-time-machine",
    "shelf": "wonder",
    "motif": "hourglass",
    "coverColor": "#355776",
    "pageCount": 60,
    "description": "An inventor journeys across the centuries to see what becomes of humankind."
  },
  {
    "id": "common-sense",
    "title": "Common Sense",
    "author": "Thomas Paine",
    "itemId": "library-book-common-sense",
    "shelf": "letters",
    "motif": "quill",
    "coverColor": "#80623a",
    "pageCount": 27,
    "description": "Thomas Paine’s argument for independence, first published in 1776."
  },
  {
    "id": "secret-garden",
    "title": "The Secret Garden",
    "author": "Frances Hodgson Burnett",
    "itemId": "library-book-secret-garden",
    "shelf": "wonder",
    "motif": "flower",
    "coverColor": "#486d36",
    "pageCount": 151,
    "description": "A neglected garden and a lonely young girl bring new life to one another."
  },
  {
    "id": "romeo-juliet",
    "title": "Romeo and Juliet",
    "author": "William Shakespeare",
    "itemId": "library-book-romeo-juliet",
    "shelf": "letters",
    "motif": "rose",
    "coverColor": "#813c50",
    "pageCount": 114,
    "description": "Two young lovers risk everything in a city divided by an ancient feud."
  },
  {
    "id": "inferno-dore",
    "title": "Inferno · Illustrated",
    "author": "Dante Alighieri · H. F. Cary",
    "itemId": "library-book-inferno-dore",
    "shelf": "poetry",
    "motif": "flame",
    "coverColor": "#70372d",
    "pageCount": 340,
    "description": "Dante’s descent into the underworld, translated by H. F. Cary and illustrated by Gustave Doré."
  }
].map(Object.freeze));
export function portableLibraryBook(id){return PORTABLE_LIBRARY_BOOKS.find(b=>b.id===id||b.itemId===id)||null;}
