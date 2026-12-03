import type { APIRoute } from 'astro';
import { lockupLine } from '../../brand/lockup-svg';

export const GET: APIRoute = () => new Response(lockupLine(), { headers: { 'Content-Type': 'image/svg+xml' } });
