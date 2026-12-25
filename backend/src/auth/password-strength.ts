/**
 * Analisa kekuatan password secara lokal.
 * Password TIDAK PERNAH dikirim ke AI — yang dikirim hanya ringkasan ciri-cirinya.
 */

export interface PasswordAnalysis {
  length: number;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  hasRepeatedChars: boolean;
  hasSequence: boolean;
  looksLikeCommonWord: boolean;
  score: number; // 0..100
  level: 'lemah' | 'sedang' | 'kuat';
  issues: string[];
}

// Pola password yang sering dipakai dan mudah ditebak.
const COMMON_WORDS = [
  'password',
  'passw0rd',
  'qwerty',
  'admin',
  'letmein',
  'welcome',
  'iloveyou',
  'monkey',
  'dragon',
  'sunshine',
  'rahasia',
  'novapay',
  'indonesia',
];

const SEQUENCES = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function containsSequence(lower: string): boolean {
  for (const seq of SEQUENCES) {
    for (let i = 0; i + 4 <= seq.length; i += 1) {
      const chunk = seq.slice(i, i + 4);
      if (lower.includes(chunk) || lower.includes([...chunk].reverse().join(''))) {
        return true;
      }
    }
  }
  return false;
}

export function analyzePassword(password: string): PasswordAnalysis {
  const lower = password.toLowerCase();

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const hasRepeatedChars = /(.)\1{2,}/.test(password);
  const hasSequence = containsSequence(lower);
  const looksLikeCommonWord = COMMON_WORDS.some((word) => lower.includes(word));

  const variety = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  let score = 0;
  score += Math.min(password.length, 16) * 4; // maksimal 64
  score += variety * 9; // maksimal 36

  if (hasRepeatedChars) score -= 15;
  if (hasSequence) score -= 20;
  if (looksLikeCommonWord) score -= 30;
  if (password.length < 8) score -= 20;

  score = Math.max(0, Math.min(100, score));

  const issues: string[] = [];
  if (password.length < 12) issues.push('panjang password di bawah 12 karakter');
  if (!hasUpper) issues.push('tidak ada huruf kapital');
  if (!hasLower) issues.push('tidak ada huruf kecil');
  if (!hasDigit) issues.push('tidak ada angka');
  if (!hasSymbol) issues.push('tidak ada simbol');
  if (hasRepeatedChars) issues.push('ada karakter yang berulang tiga kali atau lebih');
  if (hasSequence) issues.push('mengandung urutan keyboard/angka yang mudah ditebak');
  if (looksLikeCommonWord) issues.push('mengandung kata yang umum dipakai sebagai password');

  const level: PasswordAnalysis['level'] = score >= 75 ? 'kuat' : score >= 45 ? 'sedang' : 'lemah';

  return {
    length: password.length,
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol,
    hasRepeatedChars,
    hasSequence,
    looksLikeCommonWord,
    score,
    level,
    issues,
  };
}

/** Saran cadangan kalau AI tidak tersedia (GROQ_API_KEY kosong / error). */
export function buildFallbackAdvice(analysis: PasswordAnalysis): string {
  if (analysis.issues.length === 0) {
    return 'Password sudah kuat: panjang, memakai huruf besar-kecil, angka, dan simbol. Jangan dipakai ulang di layanan lain.';
  }

  return `Password tergolong ${analysis.level}. Yang perlu diperbaiki: ${analysis.issues.join('; ')}. Gunakan minimal 12 karakter dengan campuran huruf besar, huruf kecil, angka, dan simbol, serta hindari kata atau urutan yang mudah ditebak.`;
}

/** Deskripsi ciri password untuk dikirim ke AI (tanpa isi password-nya). */
export function describeForAi(analysis: PasswordAnalysis): string {
  return [
    `Panjang: ${analysis.length} karakter`,
    `Huruf kecil: ${analysis.hasLower ? 'ada' : 'tidak ada'}`,
    `Huruf kapital: ${analysis.hasUpper ? 'ada' : 'tidak ada'}`,
    `Angka: ${analysis.hasDigit ? 'ada' : 'tidak ada'}`,
    `Simbol: ${analysis.hasSymbol ? 'ada' : 'tidak ada'}`,
    `Karakter berulang: ${analysis.hasRepeatedChars ? 'ya' : 'tidak'}`,
    `Urutan mudah ditebak: ${analysis.hasSequence ? 'ya' : 'tidak'}`,
    `Mengandung kata umum: ${analysis.looksLikeCommonWord ? 'ya' : 'tidak'}`,
    `Skor hitungan sistem: ${analysis.score}/100 (${analysis.level})`,
  ].join('\n');
}
