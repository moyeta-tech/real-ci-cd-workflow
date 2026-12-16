const express = require('express');
const { collectDefaultMetrics, register, Counter, Histogram } = require('prom-client');

collectDefaultMetrics();

const app = express();

app.use(express.json());

const contadorRequests = new Counter({ name: 'http_requests_local', help: 'Cantidad total de requests', labelNames: ['metodo', 'ruta', 'codigo'] })
const histogram = new Histogram({ name: 'http_duration_seconds', help: 'Duracion en segundos de las requests', labelNames: ['metodo', 'ruta', 'codigo'] })

const middleware = (req, res, next) => {
  const end = histogram.startTimer()
  res.on('finish', () => {
    contadorRequests.inc({ metodo: req.method, ruta: req.path, codigo: res.statusCode })
    end({ metodo: req.method, ruta: req.path, codigo: res.statusCode })
  })
  next()
}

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

app.use(middleware)

app.get('/salud/pacientes', (req, res) => {
  res.json(PACIENTES)
})


app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType)
  res.send(await register.metrics())
})

app.get('/error', async (req, res) => {
  res.status(500).send('Error del servidor')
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
