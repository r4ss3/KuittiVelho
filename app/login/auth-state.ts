export type AuthFormState = {
  error: string | null
  notice: string | null
}

export const initialAuthState: AuthFormState = { error: null, notice: null }
