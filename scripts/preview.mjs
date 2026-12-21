// For a managed preview only. The normal Windows launcher binds to loopback.
process.env.HOST = '0.0.0.0'
process.env.PORT = '3000'
await import('./serve.mjs')
