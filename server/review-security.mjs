export const reviewHeaders={
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'X-Robots-Tag':'noindex, nofollow'
};
export const previewCSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; media-src 'self' https: blob:; connect-src 'self' https://api.openverse.org https://commons.wikimedia.org; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
export function gatewayAllowed({host,origin,site,method,path},allowedOrigins,port=8787){
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return false;
 if(site==='cross-site')return false;
 if(origin&&!allowedOrigins.includes(origin))return false;
 if(!['GET','HEAD'].includes(method)&&!origin)return false;
 return true
}
export function providerError(error){const m=error instanceof Error?error.message:'';return /^(?:Invalid request|Invalid stock search|Invalid job ID|Image provider is assigned automatically|Image generation is not configured|Image generation capacity exhausted or not configured|Provider not configured(?:: [A-Z_]+)?|Provider HTTP \d{3}|Image provider HTTP \d{3}|Image too large|Unexpected image response|Empty provider output|AI writing is disabled by the gateway usage limits\.|Daily AI writing limit reached\. Try the local draft or return after midnight UTC\.|This project has reached its daily AI writing limit\.|AI writing quota storage is unavailable\. No request was sent\.|ComfyUI rejected workflow|Workflow requires an exact \{\{PROMPT\}\} input|Image quota ledger unavailable; generation stopped|Invalid image quota ledger; generation stopped)$/.test(m)?m:'Provider request failed. Check private gateway configuration.'}
