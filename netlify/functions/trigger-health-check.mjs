// Starts the "Health Monitor" GitHub workflow every hour.
// GitHub delays its own scheduled runs by hours, so Netlify does the timing
// and GitHub still runs the checks (scripts/monitor.js).
//
// Dry run unless HEALTH_TRIGGER_MODE is "live". One attempt per hour, no retries.
// HEALTH_CHECK_GITHUB_TOKEN: fine-grained token, this repo only, Actions read/write.

const TIMEOUT_MS = 10_000;

export default async () => {
  const repo = process.env.GITHUB_REPO || 'jonathantubay06/system-status-monitor';
  const url = `https://api.github.com/repos/${repo}/actions/workflows/monitor.yml/dispatches`;

  if (process.env.HEALTH_TRIGGER_MODE !== 'live') {
    console.log(`[dry run] would start the health check: POST ${url}`);
    return;
  }

  const token = process.env.HEALTH_CHECK_GITHUB_TOKEN;
  if (!token) throw new Error('HEALTH_CHECK_GITHUB_TOKEN is not set, health check not started');

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'system-status-monitor',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ref: 'main' }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GitHub refused to start the health check: HTTP ${res.status}`);
  console.log('Health check started');
};

export const config = { schedule: '@hourly' };
