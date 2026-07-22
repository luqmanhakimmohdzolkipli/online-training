import { createApp } from '../apps/api/dist/app.js'

let app
try {
  app = createApp()
} catch (err) {
  console.error('createApp failed', err)
  app = (req, res) => {
    res.statusCode = 500
    res.setHeader('content-type', 'application/json')
    res.end(
      JSON.stringify({
        error: 'API boot failed',
        message: err instanceof Error ? err.message : String(err),
      }),
    )
  }
}

export default app
