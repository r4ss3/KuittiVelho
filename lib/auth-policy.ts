/**
 * Vertaa kirjautumissähköpostia ADMIN_EMAIL-arvoon.
 * Tyhjä tai puuttuva ylläpitäjän osoite ei anna oikeuksia kenellekään.
 * Vertailu on pituustarkistuksen jälkeen vakioaikainen.
 */
export function isAdminEmail(
  email: string | null | undefined,
  adminEmail: string | null | undefined,
): boolean {
  if (!email || !adminEmail) return false
  const left = email.trim().toLowerCase()
  const right = adminEmail.trim().toLowerCase()
  if (left.length === 0 || left.length !== right.length) return false
  let mismatch = 0
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return mismatch === 0
}
