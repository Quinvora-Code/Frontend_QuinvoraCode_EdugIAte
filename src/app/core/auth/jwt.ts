/**
 * Lectura local del vencimiento del token de acceso. No valida la firma (eso lo hace el API); solo sirve
 * para renovar la sesion un poco antes de que venza y ahorrar el viaje de ida y vuelta de un 401.
 */
export const tokenExpiresAt = (token: string | null | undefined): number | null => {
  const payload = token?.split('.')[1];
  if (!payload) {
    return null;
  }
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
};

export const isTokenExpiring = (token: string | null | undefined, marginMs = 30_000): boolean => {
  const expiresAt = tokenExpiresAt(token);
  return expiresAt !== null && expiresAt - marginMs <= Date.now();
};
