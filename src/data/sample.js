// DEMO DATA ONLY. This is also the JSON shape your FastAPI endpoint should return.
export const SAMPLE_REQUEST =
  'Hi! We need a modern website for our bakery, ASAP. It should have a menu page and a contact form. I will send the photos next week.'

export const SAMPLE_RESULT = {
  points: [
    { id: 'p1', category: 'Deliverable', status: 'confirmed', text: 'Website for a bakery', quote: 'website for our bakery' },
    { id: 'p2', category: 'Feature', status: 'confirmed', text: 'Menu page', quote: 'a menu page' },
    { id: 'p3', category: 'Feature', status: 'confirmed', text: 'Contact form', quote: 'a contact form' },
    { id: 'p4', category: 'Responsibility', status: 'confirmed', text: 'Client will send photos', quote: 'I will send the photos next week' },
    { id: 'p5', category: 'Design', status: 'unclear', text: 'Visual style is not defined', quote: 'modern' },
    { id: 'p6', category: 'Deadline', status: 'unclear', text: 'No actual date given', quote: 'ASAP' },
    { id: 'p7', category: 'Content', status: 'missing', text: 'Who writes the page text?', quote: null },
    { id: 'p8', category: 'Acceptance', status: 'missing', text: 'What counts as done?', quote: null },
  ],
  questions: [
    { id: 'q1', priority: 'High', text: 'What date do you need the website to be live?' },
    { id: 'q2', priority: 'High', text: 'What should be finished for you to consider the project complete?' },
    { id: 'q3', priority: 'Medium', text: 'Who will write the text for each page?' },
    { id: 'q4', priority: 'Medium', text: 'Can you share two or three websites whose style you like?' },
  ],
}
