/**
 * Limite simples de pedidos por IP e por minuto (memória). Sem dependências.
 * Responde 429 com o motivo e o cabeçalho Retry-After.
 */
export function rateLimit({ max, windowMs = 60_000, name = 'pedidos' }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'local';
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      if (hits.size > 10_000) hits.clear();
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: `Demasiados ${name}: máximo ${max} por minuto. Tente de novo dentro de ${retryAfter} s.` });
    }
    next();
  };
}
