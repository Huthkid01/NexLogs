/**
 * Harden admin marketing HTML before SMTP send.
 * Keeps normal letter markup (tables, inline styles, links, images) but strips
 * scriptable surfaces attackers use in HTML emails.
 */
export function sanitizeMarketingEmailHtml(html: string): string {
  let out = String(html || '');

  // Remove high-risk elements entirely (including contents).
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

  // Strip inline event handlers: onclick=, onerror=, etc.
  out = out.replace(/\son[a-z]+\s*=\s*("|&quot;)[\s\S]*?\1/gi, '');
  out = out.replace(/\son[a-z]+\s*=\s*('|&apos;)[\s\S]*?\1/gi, '');
  out = out.replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '');

  // Neutralize dangerous URL schemes in href/src/action/formaction/xlink:href.
  out = out.replace(
    /((?:href|src|action|formaction|xlink:href)\s*=\s*)(["'])\s*(?:javascript|vbscript|data\s*:\s*text\s*\/\s*html)[^"']*\2/gi,
    '$1$2#$2',
  );
  out = out.replace(
    /((?:href|src|action|formaction|xlink:href)\s*=\s*)(?:javascript|vbscript|data\s*:\s*text\s*\/\s*html)[^\s>]*/gi,
    '$1#',
  );

  // Drop expression()/behavior hacks sometimes used in old Outlook CSS.
  out = out.replace(/expression\s*\(/gi, 'invalid(');
  out = out.replace(/-moz-binding\s*:/gi, 'invalid:');
  out = out.replace(/behavior\s*:/gi, 'invalid:');

  return out.trim().slice(0, 100000);
}
