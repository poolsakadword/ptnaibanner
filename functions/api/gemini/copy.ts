import {
  Env,
  jsonResponse,
  requireGeminiKey,
  verifyPasscode,
} from '../_shared';

interface CopyRequest {
  productName: string;
  promotion: string;
  targetAudience?: string;
  brandTone?: string;
  bannerSizeLabel?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const authError = verifyPasscode(request, env);
  if (authError) return authError;

  const keyOrRes = requireGeminiKey(env);
  if (keyOrRes instanceof Response) return keyOrRes;

  let body: CopyRequest;
  try {
    body = (await request.json()) as CopyRequest;
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' }, 400);
  }

  if (!body.productName?.trim()) {
    return jsonResponse({ error: 'กรุณาระบุชื่อสินค้าหรือบริการ' }, 400);
  }

  const systemInstruction = `คุณเป็นนักออกแบบโฆษณาและ Copywriter มืออาชีพชาวไทย เชี่ยวชาญการทำแบนเนอร์ E-Commerce และ Web Ads ภาษาไทยที่สั้น กระชับ อ่านง่าย และกระตุ้นการคลิกสูง
ให้สร้างแนวคิดแบนเนอร์ 3 สไตล์ที่แตกต่างกัน:
1. "flash_sale" (โปรแรงเร่งด่วน สีสดใสสะดุดตา)
2. "luxury" (หรูหรา พรีเมียม น่าเชื่อถือ)
3. "minimal" (มินิมอล สะอาดตา ทันสมัย)

กฎสำคัญ:
- ข้อความภาษาไทยต้องเป็นธรรมชาติ ไม่ยาวเกินไปจนล้นแบนเนอร์
- headline: ไม่เกิน 35 ตัวอักษร
- subheadline: ไม่เกิน 65 ตัวอักษร
- badgeText: สั้นๆ ไม่เกิน 18 ตัวอักษร (เช่น "ลดสูงสุด 50%", "ส่งฟรีทั่วไทย", "NEW ARRIVAL")
- ctaText: ปุ่มกดสั้นๆ ไม่เกิน 16 ตัวอักษร (เช่น "ช้อปเลย", "สั่งซื้อทันที", "ดูเพิ่มเติม")
- palette: โทนสี Hex ที่ตัดกันชัดเจนและอ่านง่าย
- bgPrompt: เขียนเป็นภาษาอังกฤษเพื่อนำไปสร้างภาพพื้นหลังโฆษณา โดยต้องระบุ "no text, no letters, no watermark, clean composition with negative space for text overlay" เสมอ`;

  const userPrompt = `สินค้า/บริการ: ${body.productName}
โปรโมชั่น/จุดเด่น: ${body.promotion || 'สินค้าคุณภาพ ราคาพิเศษ'}
กลุ่มเป้าหมาย: ${body.targetAudience || 'ผู้บริโภคทั่วไปในไทย'}
โทนแบรนด์: ${body.brandTone || 'ทันสมัย น่าเชื่อถือ'}
ขนาดแบนเนอร์: ${body.bannerSizeLabel || 'Web Banner'}

ตอบกลับเป็น JSON object ที่มี key ชื่อ "variants" เป็น array 3 รายการ แต่ละรายการมี fields:
style, styleLabel, headline, subheadline, badgeText, ctaText, palette { bg, accent, text, ctaBg, ctaText }, bgPrompt`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(keyOrRes)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.8,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      return jsonResponse(
        { error: `Gemini API Error (${response.status}): ${errText}` },
        response.status,
      );
    }

    const result = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return jsonResponse({ error: 'Gemini ไม่ได้ส่งข้อความกลับมา' }, 502);
    }

    const parsed = JSON.parse(rawText);
    return jsonResponse(parsed);
  } catch (err) {
    return jsonResponse(
      {
        error:
          err instanceof Error
            ? `เกิดข้อผิดพลาดในการเรียก Gemini: ${err.message}`
            : 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ',
      },
      500,
    );
  }
};
