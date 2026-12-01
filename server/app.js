import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { errorHandler } from './middlewares/error.js'
import { notFound } from './middlewares/notFound.js'
import { requestLogger } from './middlewares/requestLogger.js'
import routes from './routes/index.js'
import { HttpError } from './utils/httpError.js'

const app = express()

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:4173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      return callback(new HttpError(403, 'El origen de la solicitud no está permitido por CORS.'))
    },
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(requestLogger)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'hardstore-api' })
})

app.use('/api', routes)
app.use(notFound)
app.use(errorHandler)

export default app
