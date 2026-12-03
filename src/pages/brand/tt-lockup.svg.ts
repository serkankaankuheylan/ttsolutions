import type { APIRoute } from 'astro';
import { lockupFill } from '../../brand/lockup-svg';

export const GET: APIRoute = () => new Response(lockupFill(), { headers: { 'Content-Type': 'image/svg+xml' } });
