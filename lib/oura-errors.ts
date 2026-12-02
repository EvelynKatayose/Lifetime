/** Never persist or display arbitrary upstream response text or credentials. */
export function classifyOuraError(httpStatus: number, payload: unknown) {
 const body = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
 const normalized = (key: string) => typeof body[key] === 'string' ? String(body[key]).trim().toLowerCase().replace(/[ _-]+/g, ' ') : '';
 const title = normalized('title'), error = normalized('error');
 let code = 'http_error';
 if (title === 'missing scopes' || error === 'invalid scope') code = 'missing_scopes';
 else if (title === 'expired token') code = 'expired_token';
 else if (title === 'token already used or revoked') code = 'revoked_token';
 else if (['invalid access token','invalid token'].includes(title) || error === 'invalid token') code = 'invalid_token';
 else if (error === 'unauthorized client') code = 'unauthorized_client';
 else if (httpStatus === 429) code = 'rate_limited';
 else if (httpStatus === 401) code = 'unauthorized_unknown';
 else if (httpStatus === 403) code = 'forbidden_unknown';
 const status = httpStatus === 429 ? 'rate_limited' : httpStatus === 401 ? 'auth_error' : httpStatus === 403 ? 'unauthorized' : 'error';
 const messages: Record<string,string> = {
  missing_scopes:'Oura reports missing permissions for this metric; no permissions were changed.',
  expired_token:'Oura reports an expired token.',
  revoked_token:'Oura reports a token already used or revoked.',
  invalid_token:'Oura reports an invalid token.',
  unauthorized_client:'Oura reports that this app is not authorized.',
  rate_limited:'Too many requests; wait before retrying.',
  unauthorized_unknown:'Authorization rejected for this metric; the specific reason is not available.',
  forbidden_unknown:'Access forbidden for this metric; check availability and account access.',
  http_error:'The request did not complete.'
 };
 return {status, errorCode:code, detail:`Oura HTTP ${httpStatus} · ${code} · ${messages[code]}`};
}
export async function safeOuraError(response: Response) {
 // Bounded, in-memory parsing only. Raw title/detail/body are never returned or logged.
 let payload: unknown = null;
 try {
  const reader = response.body?.getReader();
  if (reader) {
   const chunks: Uint8Array[]=[]; let size=0;
   try {
    while (true) { const {done,value}=await reader.read(); if(done)break; size+=value.byteLength;
     if(size>16384){await reader.cancel();break;} chunks.push(value);
    }
    if(size<=16384){const all=new Uint8Array(size);let at=0;for(const chunk of chunks){all.set(chunk,at);at+=chunk.length;}payload=JSON.parse(new TextDecoder().decode(all));}
   } finally {reader.releaseLock();}
  }
 } catch { /* malformed or unavailable error body: status-only classification */ }
 return classifyOuraError(response.status,payload);
}
