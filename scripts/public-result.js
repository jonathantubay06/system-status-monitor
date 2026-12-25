// What a project may show publicly. dashboard/status.json is committed to a
// public repo and served by the site, so only the fields listed here are written.
// Login details stay in Airtable and never reach that file.

const PUBLIC_FIELDS = ['airtableId', 'name', 'type', 'alertEmail', 'id', 'group', 'alertThreshold', 'alertChannel'];

// Drops the query and hash: a Softr magic link carries its sign-in token there.
function publicUrl(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return '';
  }
}

function publicResult(project, result) {
  const shown = Object.fromEntries(PUBLIC_FIELDS.map(f => [f, project[f]]));
  return { ...shown, url: publicUrl(project.url), checkedAt: new Date().toISOString(), ...result };
}

module.exports = { publicResult, publicUrl };
