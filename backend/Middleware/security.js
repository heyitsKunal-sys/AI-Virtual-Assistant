const allowed = new Set((process.env.DASHBOARD_ORIGINS || "http://localhost:5173,https://ai-virtual-assistant-ukw3.onrender.com").split(",").map(s=>s.trim()));
export const dashboardOrigins = [...allowed];
export function dashboardGuard(req,res,next) {res.set("Cache-Control","no-store");if(!["GET","HEAD","OPTIONS"].includes(req.method) && (!allowed.has(req.get("Origin")) || !req.is("application/json"))) return res.status(403).json({message:"Untrusted dashboard request"});next();}
export function securityHeaders(req,res,next){res.set({"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"});next();}
export function safeError(error,req,res,next){if(res.headersSent)return next(error);return res.status(error.status===413?413:error.status===400?400:503).json({message:"Request could not be processed"});}
