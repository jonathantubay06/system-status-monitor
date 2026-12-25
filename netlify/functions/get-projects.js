// netlify/functions/get-projects.js
const BASE_ID   = process.env.AIRTABLE_BASE_ID;
const API_TOKEN = process.env.AIRTABLE_TOKEN;
const BASE_URL  = `https://api.airtable.com/v0/${BASE_ID}/Projects`;

function slugify(str) {
  return (str||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
}

const ch = () => ({ 'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization,Content-Type' });

// Admin only: the records include login details.
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode:200, headers:ch(), body:'' };

  const token = (event.headers['authorization']||'').replace('Bearer ','');
  if (!token || token !== process.env.ADMIN_PASSWORD) {
    return { statusCode:401, headers:ch(), body:JSON.stringify({ error:'Unauthorized' }) };
  }

  try {
    const res  = await fetch(`${BASE_URL}?view=Grid%20view`, {
      headers: { Authorization: `Bearer ${API_TOKEN}` }
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`Airtable error: ${res.status} ${text}`);
    const data = JSON.parse(text);
    const projects = (data.records||[]).map(r => ({
      airtableId:   r.id,
      name:         r.fields['Project Name'] || '',
      type:         (r.fields['Type']||'shopify').toLowerCase(),
      url:          r.fields['URL'] || '',
      alertEmail:   r.fields['Alert Email'] || '',
      id:           slugify(r.fields['Project Name']),
      checkPage:    r.fields['Check Page'] || '',
      loginEmail:   r.fields['Login Email'] || '',
      loginPassword:r.fields['Login Password'] || '',
      group:        r.fields['Client'] || '',
      alertThreshold: parseInt(r.fields['Alert Threshold (min)']) || 0,
      alertChannel: (r.fields['Alert Channel'] || 'email').toLowerCase(),
    }));
    return {
      statusCode: 200,
      headers: ch(),
      body: JSON.stringify({ projects }),
    };
  } catch(e) {
    return {
      statusCode: 500,
      headers: ch(),
      body: JSON.stringify({ error: e.message }),
    };
  }
};