# Service Pulse

An operations dashboard for reviewing 30 days of service reliability, latency,
traffic, and cost data.

## Run

From the repository root:

```bash
./start.sh
```

The script installs dependencies when needed and starts both parts of the app in
one Next.js process:

- Dashboard: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:3000/api/usage](http://localhost:3000/api/usage)

Arguments are forwarded to Next.js. For example, to use another port:

```bash
./start.sh -p 3100
```

Press `Ctrl+C` to stop both the frontend and API.

## Test

```bash
npm --prefix apps/web test
```

The test suite covers data cleanup, weighted aggregation, inclusive filtering,
deterioration detection, and API filter validation.
