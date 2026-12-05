/**
 * Harden admin marketing HTML before preview/send.
 * Mirrors supabase/functions/_shared/sanitize-email-html.ts.
 */
export function sanitizeMarketingEmailHtml(html: string): string {
  let out = String(html || '');

  const blockTags = [
    'script',
    'iframe',
    'object',
    'embed',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'base',
    'meta',
    'link',
    'svg',
    'math',
  ];
  for (const tag of blockTags) {
    const paired = new RegExp(`<${tag}\\b[^<]*(?:(?!<\\/${tag}>)<[^<]*)*<\\/${tag}>`, 'gi');
    out = out.replace(paired, '');
    out = out.replace(new RegExp(`<${tag}\\b[^>]*>`, 'gi'), '');
  }

  out = out.replace(/\son[a-z]+\s*=\s*("|&quot;)[\s\S]*?\1/gi, '');
  out = out.replace(/\son[a-z]+\s*=\s*('|&apos;)[\s\S]*?\1/gi, '');
  out = out.replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '');

  out = out.replace(
    /((?:href|src|action|formaction|xlink:href)\s*=\s*)(["'])\s*(?:javascript|vbscript|data\s*:\s*text\s*\/\s*html)[^"']*\2/gi,
    '$1$2#$2',
  );
  out = out.replace(
    /((?:href|src|action|formaction|xlink:href)\s*=\s*)(?:javascript|vbscript|data\s*:\s*text\s*\/\s*html)[^\s>]*/gi,
    '$1#',
  );

  out = out.replace(/expression\s*\(/gi, 'invalid(');
  out = out.replace(/-moz-binding\s*:/gi, 'invalid:');
  out = out.replace(/behavior\s*:/gi, 'invalid:');

  return out.trim().slice(0, 100000);
}
