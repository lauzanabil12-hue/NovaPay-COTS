/**
 * Kunci penanda tangan JWT, dibaca dari .env.
 *
 * Sengaja TIDAK ada nilai cadangan: tanpa JWT_SECRET, aplikasi menolak
 * menyala. Nilai cadangan yang tertulis di kode akan ikut masuk Git,
 * sehingga siapa pun yang melihat repo bisa memalsukan token login.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error(
      [
        '',
        'JWT_SECRET belum diatur, aplikasi dihentikan.',
        '',
        'Cara memperbaiki, di dalam folder backend/:',
        '  1. Salin .env.example jadi .env',
        '       copy .env.example .env      (Windows)',
        '       cp .env.example .env        (macOS/Linux)',
        '  2. Isi JWT_SECRET dengan nilai acak:',
        '       node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64url\'))"',
        '',
      ].join('\n'),
    );
  }

  return secret;
}
