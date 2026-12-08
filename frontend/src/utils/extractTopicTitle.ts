export function extractTopicTitle(prompt: string): string {
  const original = prompt.trim();
  if (!original) return 'หัวข้อใหม่';

  let title = original
    .replace(/[*_`#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  title = title
    .replace(/^(?:(?:ฉัน|ผม|หนู|เรา)\s*)?(?:อยาก|ต้องการ|ขอ)\s*(?:จะ\s*)?(?:เรียน|ศึกษา|ฝึก|ทำความเข้าใจ)\s*(?:เกี่ยวกับ|เรื่อง)?\s*/i, '')
    .replace(/^(?:ช่วย\s*)?สอน\s*(?:ฉัน|ผม|หนู)?\s*(?:เกี่ยวกับ|เรื่อง)?\s*/i, '')
    .replace(/^python\s*(?:เรื่อง|เกี่ยวกับ)?\s*/i, '')
    .replace(/\s*(?:หน่อย|ด้วย)?\s*(?:นะคะ|นะครับ|ค่ะ|ครับ|คะ)\s*[.!?]*$/i, '')
    .replace(/[.!?]+$/g, '')
    .trim();

  return (title || original).slice(0, 64);
}
