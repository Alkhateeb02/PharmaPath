import { describe, it, expect } from 'vitest';
import { POST as registerHandler } from '../../app/api/auth/register/route';
import { POST as loginHandler } from '../../app/api/auth/login/route';
import { GET as meHandler } from '../../app/api/auth/me/route';
import { POST as logoutHandler } from '../../app/api/auth/logout/route';
import { GET as opportunitiesHandler } from '../../app/api/opportunities/route';
import { NextRequest } from 'next/server';

function createJsonRequest(url: string, method: string, body?: any, cookies?: { name: string; value: string }[]) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (cookies) {
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
    headers.set('Cookie', cookieHeader);
  }
  return new NextRequest(new URL(url, 'http://localhost:3000'), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('API Route Handlers Suite', () => {
  it('registers a user via POST /api/auth/register and sets HttpOnly cookie', async () => {
    const req = createJsonRequest('http://localhost:3000/api/auth/register', 'POST', {
      email: 'api-student@test.com',
      password: 'StrongPassword123!',
      fullName: 'API Student',
      accountType: 'student',
    });

    const res = await registerHandler(req);
    expect(res.status).toBe(201);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.user.email).toBe('api-student@test.com');

    // Verify cookie was set
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toBeDefined();
    expect(setCookie).toContain('token=');
    expect(setCookie).toContain('HttpOnly');
  });

  it('rejects login with mismatched role via POST /api/auth/login', async () => {
    const req = createJsonRequest('http://localhost:3000/api/auth/login', 'POST', {
      email: 'api-student@test.com',
      password: 'StrongPassword123!',
      expectedRole: 'coordinator',
    });

    const res = await loginHandler(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/Please select the correct tab/);
  });

  it('clears token cookie on POST /api/auth/logout', async () => {
    const req = createJsonRequest('http://localhost:3000/api/auth/logout', 'POST');
    const res = await logoutHandler(req);
    expect(res.status).toBe(200);

    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toBeDefined();
    expect(setCookie).toContain('Max-Age=0');
  });

  it('returns active opportunities via GET /api/opportunities', async () => {
    const req = createJsonRequest('http://localhost:3000/api/opportunities', 'GET');
    const res = await opportunitiesHandler(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.opportunities)).toBe(true);
  });
});
