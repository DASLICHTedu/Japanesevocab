/**
 * Vercel Serverless Function: POST /api/oauth/token
 * Tauscht Clerk OAuth Authorization Code & Refresh Token serverseitig aus,
 * sodass CLERK_CLIENT_SECRET niemals im Frontend-Code landet.
 *
 * Vercel Environment Variables:
 * - CLERK_CLIENT_SECRET (aus Clerk Dashboard)
 * - CLERK_CLIENT_ID (optional, Default: 0QlogjXqwl6Aygp5)
 * - CLERK_ISSUER (optional, Default: https://clerk.ducklingos.me)
 */
module.exports = async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
    }

    if (req.method !== 'POST') {
        res.status(405).json({ error: 'method_not_allowed' });
        return;
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (!body.grant_type) {
        res.status(400).json({ error: 'invalid_request', error_description: 'Missing grant_type' });
        return;
    }

    const issuer = (process.env.CLERK_ISSUER || 'https://clerk.ducklingos.me').replace(/\/+$/, '');
    const clientId = body.client_id || process.env.CLERK_CLIENT_ID || '0QIogjXqwl6Aygp5';
    const clientSecret = process.env.CLERK_CLIENT_SECRET || '';

    const params = new URLSearchParams();
    params.set('grant_type', body.grant_type);
    params.set('client_id', clientId);
    if (clientSecret) params.set('client_secret', clientSecret);
    if (body.code) params.set('code', body.code);
    if (body.redirect_uri) params.set('redirect_uri', body.redirect_uri);
    if (body.code_verifier) params.set('code_verifier', body.code_verifier);
    if (body.refresh_token) params.set('refresh_token', body.refresh_token);

    try {
        const clerkRes = await fetch(`${issuer}/oauth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
        });
        const data = await clerkRes.json().catch(() => ({ error: 'invalid_response' }));
        res.status(clerkRes.status).json(data);
    } catch (err) {
        res.status(502).json({ error: 'upstream_error', error_description: err.message });
    }
};
