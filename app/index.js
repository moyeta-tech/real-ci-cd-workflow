const express = require('express')

const app = express();

app.use(express.json());

const PACIENTES = [
  {
    nombre: 'Martin Dorrego',
    dni: '34567985'
  },
  {
    nombre: 'Joaquin Pacheco',
    dni: '45876924'
  },
  {
    nombre: 'Camila',
    dni: '30758932'
  }
]

app.get('/salud/pacientes', (req, res) => {
  res.json(PACIENTES)
})

app.get('/', (req, res) => {
  res.send('Hola a todos, entra a: /salud/pacientes para ver los pacientes cargados')
})

if (require.main === module) {
  app.listen(3000, () => {
    console.log('Servidor levantado en puerto 3000')
  });
}
module.exports = app;
