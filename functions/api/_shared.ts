export interface Env {
  AI?: Ai;
  GEMINI_API_KEY?: string;
  APP_PASSCODE?: string;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function verifyPasscode(request: Request, env: Env): Response | null {
  const requiredPasscode = env.APP_PASSCODE?.trim();
  if (!requiredPasscode) {
    return null;
  }

  const provided = request.headers.get('X-App-Passcode')?.trim() ?? '';
  if (provided !== requiredPasscode) {
    return jsonResponse(
      { error: 'รหัสผ่านไม่ถูกต้อง กรุณายืนยันตัวตนอีกครั้ง' },
      401,
    );
  }
  return null;
}

export function requireGeminiKey(env: Env): string | Response {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) {
    return jsonResponse(
      {
        error:
          'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บน Cloudflare Pages (Environment Variables)',
      },
      500,
    );
  }
  return key;
}
