const supertest = require('supertest');
const app = require('./index.js');

test('api/endpoints', async () => {
  const res = await supertest(app).get('/salud/pacientes')
  expect(res.status).toBe(200)
  expect(Array.isArray(res.body)).toBe(true)
})
