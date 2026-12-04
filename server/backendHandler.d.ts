import type { IncomingMessage, ServerResponse } from 'node:http';

export function handleBackendRequest(req: IncomingMessage, res: ServerResponse): Promise<void>;
export function normalizeBranchName(rawBranch: string): string;
export function normalizeSubjectName(rawSubject: string): string;
export function verifySessionToken(token: string): any;
export function createSessionToken(payload: any, expiresInSeconds?: number): string;
export function createCsrfToken(clientId?: string): string;
export function verifyCsrfToken(token: string, maxAgeMs?: number): boolean;
export function createMediaStreamToken(materialId: string, userId?: string, clientIp?: string, expiresInSeconds?: number): string;
export function verifyMediaStreamToken(token: string): { materialId: string; userId: string; tokenIp: string; exp: number } | null;
export function safeCompare(a: string, b: string): boolean;
export function stripPrototypePollution(data: any): any;
export function sanitizeInput(value: string): string;
export function sanitizeUrl(rawUrl: string): string;
export function writeAuditLog(action: string, details?: any, clientIp?: string, actor?: any): void;
export const SECURITY_HEADERS: Record<string, string>;
