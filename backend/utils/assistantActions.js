export function normalizeRoutes(input, currentUrl) {
    let origin;
    try { const u = new URL(currentUrl); if (!/^https?:$/.test(u.protocol)) return []; origin = u.origin; } catch { return []; }
    const ids = new Set();
    return (Array.isArray(input) ? input : []).slice(0, 80).flatMap(route => {
        if (!route || typeof route.id !== "string" || !/^r[1-9][0-9]*$/.test(route.id) || ids.has(route.id) || typeof route.path !== "string" || !route.path.startsWith("/") || route.path.startsWith("//") || /[\\\x00-\x20]/.test(route.path)) return [];
        try {
            const url = new URL(route.path, origin);
            if (url.origin !== origin || url.search || url.pathname + url.hash !== route.path) return [];
            ids.add(route.id);
            return [{ id: route.id, path: route.path, label: String(route.label || route.path).slice(0,120) }];
        } catch { return []; }
    });
}
export function resolveAction(raw, routes, enabled, controls = []) {
    const fail = (message) => ({ valid: false, action: "answer", aiResponse: message });
    if (typeof raw !== "string") return fail("I couldn't process that request.");
    if (/^The AI (is busy|daily quota)/i.test(raw)) return fail(raw);
    let value;
    try { value = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")); } catch { return fail("I couldn't interpret the assistant response. Please try again."); }
    if (!value || typeof value.response !== "string" || !value.response.trim()) return fail("I couldn't interpret the assistant response.");
    if (value.action === "guide") {
        if (!enabled || !controls.includes(value.controlLabel)) return fail("I couldn't find an available navigation control.");
        return {valid:true, action:"guide", controlLabel:value.controlLabel, response:"Please select the highlighted control."};
    }
    if (value.action === "navigate") {
        const route = enabled && routes.find(r => r.id === value.targetId);
        if (!route) return { valid: true, action: "answer", aiResponse: "I couldn't find an available destination for that request." };
        return { valid: true, action: "navigate", targetId: route.id, path: route.path, response: `Opening ${route.label}.` };
    }
    if (value.action === "account" || value.action === "answer") return { valid: true, action: value.action, aiResponse: value.response.slice(0, 1500) };
    return fail("I couldn't interpret the assistant response.");
}
