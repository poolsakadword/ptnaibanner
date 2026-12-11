import {
  Env,
  jsonResponse,
  requireGeminiKey,
  verifyPasscode,
} from '../_shared';

interface ImageRequest {
  prompt: string;
  aspectRatio?: string;
  provider?: 'cloudflare' | 'gemini';
}

const VALID_ASPECT_RATIOS = new Set([
  '1:1',
  '3:4',
  '4:3',
  '9:16',
  '16:9',
  '21:9',
]);

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const authError = verifyPasscode(request, env);
  if (authError) return authError;

  let body: ImageRequest;
  try {
    body = (await request.json()) as ImageRequest;
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' }, 400);
  }

  const prompt = body.prompt?.trim();
  if (!prompt) {
    return jsonResponse(
      { error: 'กรุณาระบุ Prompt สำหรับสร้างภาพพื้นหลัง' },
      400,
    );
  }

  const enhancedPrompt = `${prompt}. Professional commercial advertising background photography, studio lighting, high resolution, clean composition with generous negative space for text overlay, strictly NO text, NO letters, NO words, NO numbers, NO watermarks, NO logos.`;

  const preferredProvider =
    body.provider || (env.AI ? 'cloudflare' : 'gemini');

  // 1. Cloudflare Workers AI (ฟรี 10,000 Neurons/วัน ด้วย FLUX.1-schnell)
  if (preferredProvider === 'cloudflare') {
    if (!env.AI) {
      return jsonResponse(
        {
          error:
            'ยังไม่ได้ผูก Workers AI Binding (AI) บน Cloudflare Pages กรุณาตรวจสอบ wrangler.toml หรือ Dashboard Settings > Functions > Bindings',
        },
        500,
      );
    }

    try {
      const result = (await env.AI.run(
        '@cf/black-forest-labs/flux-1-schnell',
        {
          prompt: enhancedPrompt,
          steps: 4,
        },
      )) as { image?: string };

      if (!result?.image) {
        return jsonResponse(
          { error: 'Cloudflare Workers AI ไม่ได้ส่งข้อมูลรูปภาพกลับมา' },
          502,
        );
      }

      const mimeType = result.image.startsWith('iVBOR')
        ? 'image/png'
        : 'image/jpeg';

      return jsonResponse({
        dataUrl: `data:${mimeType};base64,${result.image}`,
        mimeType,
        provider: 'cloudflare',
      });
    } catch (err) {
      return jsonResponse(
        {
          error:
            err instanceof Error
              ? `Cloudflare AI Error: ${err.message}`
              : 'เกิดข้อผิดพลาดในการสร้างภาพด้วย Cloudflare AI',
        },
        500,
      );
    }
  }

  // 2. Google Gemini Image API (ต้องเปิด Billing บน Google AI Studio)
  const keyOrRes = requireGeminiKey(env);
  if (keyOrRes instanceof Response) return keyOrRes;

  const safeRatio = VALID_ASPECT_RATIOS.has(body.aspectRatio ?? '')
    ? body.aspectRatio!
    : '16:9';

  try {
    const modelsToTry = ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-2.1'];
    let response: Response | null = null;

    for (const modelName of modelsToTry) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(keyOrRes)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: enhancedPrompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE'],
              imageConfig: {
                aspectRatio: safeRatio,
              },
            },
          }),
        },
      );
      response = res;
      if (res.status !== 404) {
        break;
      }
    }

    if (!response) {
      return jsonResponse({ error: 'ไม่สามารถเชื่อมต่อ Gemini Image API ได้' }, 502);
    }

    if (!response.ok) {
      const errText = await response.text();
      return jsonResponse(
        { error: `Gemini Image API Error (${response.status}): ${errText}` },
        response.status,
      );
    }

    const result = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const parts = result.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart?.inlineData?.data) {
      return jsonResponse(
        { error: 'Gemini ไม่ได้ส่งข้อมูลรูปภาพกลับมา กรุณาลองปรับ Prompt ใหม่' },
        502,
      );
    }

    const mimeType = imagePart.inlineData.mimeType || 'image/png';
    return jsonResponse({
      dataUrl: `data:${mimeType};base64,${imagePart.inlineData.data}`,
      mimeType,
      provider: 'gemini',
    });
  } catch (err) {
    return jsonResponse(
      {
        error:
          err instanceof Error
            ? `เกิดข้อผิดพลาดในการสร้างภาพ: ${err.message}`
            : 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ',
      },
      500,
    );
  }
};
