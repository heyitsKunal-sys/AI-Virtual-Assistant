import { randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import * as cheerio from "cheerio";
import User from "../Models/user.model.js";
import { fetchPage } from "./crawler.service.js";

export function normalizeOrigin(value) {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || isIP(url.hostname) || !url.hostname.includes('.') || url.hostname.endsWith('.') || !/^[a-z0-9.-]+$/.test(url.hostname) || /\.(local|internal|localhost|test|invalid)$/.test(url.hostname)) throw new Error('Invalid public website');
    return url.origin;
}
export const createVerificationToken = () => randomBytes(32).toString('hex');
export async function verifyDomain(record) {
    const url = new URL(record.origin);
    if (record.method === 'dns') {
        const resolver = new Resolver({ timeout: 3000, tries: 2 });
        const records = await resolver.resolveTxt('_chatplug.' + url.hostname);
        return records.some(parts => parts.join('') === 'chatplug-verify=' + record.token);
    }
    const response = await fetchPage(url.origin + '/');
    if (!String(response.headers['content-type']).includes('text/html')) return false;
    const $ = cheerio.load(String(response.data));
    return $('head meta[name="chatplug-verification"]').toArray().some(el => $(el).attr('content') === record.token);
}
export function isVerifiedOrigin(user, origin) {
    return !!user?.domains?.some(d => d.origin === origin && d.verifiedAt);
}
export function isBrowserAuthorized(user, origin) {
    if (process.env.CHATPLUG_LOCAL_DEV === 'true' && process.env.NODE_ENV !== 'production' && origin === 'http://localhost:5173') return !!user;
    return isVerifiedOrigin(user, origin);
}
export async function canTrain(userId, origin) {
    const user = await User.findById(userId).select('domains');
    return isVerifiedOrigin(user, origin);
}
