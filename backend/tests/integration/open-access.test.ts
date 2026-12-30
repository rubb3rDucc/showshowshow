/**
 * The app is free: every signed-in user gets every feature, whatever their old
 * plan says. The one exception is the shared network list, which is admin-only.
 * Runs the real routes and auth middleware; only Clerk's token check is mocked.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';

vi.mock('@clerk/backend', () => ({
  verifyToken: vi.fn(async (token: string) => ({ sub: token })),
}));

const { db } = await import('../../src/db/index.js');
const { buildTestApp } = await import('./test-app.js');
const { reviewsRoutes } = await import('../../src/routes/reviews.js');

const userId = crypto.randomUUID();
const adminId = crypto.randomUUID();
const contentId = crypto.randomUUID();
const networkId = crypto.randomUUID();
const as = (id: string) => ({ authorization: `Bearer clerk_${id}` });

describe('Open access', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp({ skipRateLimit: true });
    await app.register(reviewsRoutes);
    const now = new Date();
    await db
      .insertInto('users')
      .values(
        [userId, adminId].map((id) => ({
          id,
          email: `${id}@test.local`,
          password_hash: null,
          clerk_user_id: `clerk_${id}`,
          auth_provider: 'clerk' as const,
          is_admin: id === adminId,
          created_at: now,
          updated_at: now,
        }))
      )
      .execute();
    // Trial ran out long ago: under the old paywall this user was locked out
    await db
      .insertInto('user_entitlements')
      .values({
        user_id: userId,
        plan: 'preview',
        preview_expires_at: new Date('2020-01-01'),
        pro_expires_at: null,
        stripe_customer_id: null,
        created_at: now,
        updated_at: now,
      })
      .execute();
    await db
      .insertInto('content')
      .values({
        id: contentId,
        tmdb_id: 9_800_000 + Math.floor(Math.random() * 100_000),
        content_type: 'movie',
        data_source: 'tmdb',
        title: 'Open Access Movie',
        default_duration: 90,
        created_at: now,
        updated_at: now,
      } as any)
      .execute();
    await db
      .insertInto('networks')
      .values({ id: networkId, tmdb_network_id: null, name: 'Test Net', logo_path: null, origin_country: null, sort_order: 0, is_provider: false, created_at: now })
      .execute();
  });

  afterAll(async () => {
    await db.deleteFrom('users').where('id', 'in', [userId, adminId]).execute();
    await db.deleteFrom('content').where('id', '=', contentId).execute();
    await db.deleteFrom('networks').where('id', '=', networkId).execute();
    await app.close();
  });

  it('lets a user with an expired trial add, rate and remove a title', async () => {
    const added = await app.inject({ method: 'POST', url: '/api/library', headers: as(userId), payload: { content_id: contentId } });
    expect(added.statusCode).toBeLessThan(300);
    const id = added.json().id;

    const rated = await app.inject({ method: 'PATCH', url: `/api/library/${id}`, headers: as(userId), payload: { score: 9 } });
    expect(rated.statusCode).toBe(200);

    const removed = await app.inject({ method: 'DELETE', url: `/api/library/${id}`, headers: as(userId) });
    expect(removed.statusCode).toBeLessThan(300);
  });

  it('lets the same user write and read reviews', async () => {
    const created = await app.inject({ method: 'POST', url: '/api/reviews', headers: as(userId), payload: { title: 'Great' } });
    expect(created.statusCode).toBeLessThan(300);
    const list = await app.inject({ method: 'GET', url: '/api/reviews', headers: as(userId) });
    expect(list.statusCode).toBe(200);
  });

  it('still rejects signed-out requests', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/library', payload: { content_id: contentId } });
    expect(res.statusCode).toBe(401);
  });

  it('only lets admins change the shared network list', async () => {
    const url = `/api/networks/${networkId}`;
    const denied = await app.inject({ method: 'DELETE', url, headers: as(userId) });
    expect(denied.statusCode).toBe(401);
    const allowed = await app.inject({ method: 'DELETE', url, headers: as(adminId) });
    expect(allowed.statusCode).toBe(200);
  });
});
