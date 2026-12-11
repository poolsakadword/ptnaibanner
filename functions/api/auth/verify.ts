import { Env, jsonResponse } from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const required = Boolean(env.APP_PASSCODE?.trim());
  return jsonResponse({
    required,
    geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
  });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const requiredPasscode = env.APP_PASSCODE?.trim();
  if (!requiredPasscode) {
    return jsonResponse({ ok: true, required: false });
  }

  try {
    const body = (await request.json()) as { passcode?: string };
    const provided = body.passcode?.trim() ?? '';
    if (provided !== requiredPasscode) {
      return jsonResponse({ ok: false, error: 'รหัสผ่านไม่ถูกต้อง' }, 401);
    }
    return jsonResponse({ ok: true, required: true });
  } catch {
    return jsonResponse({ ok: false, error: 'ข้อมูลไม่ถูกต้อง' }, 400);
  }
};
