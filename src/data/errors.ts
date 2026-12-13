import { RepoError } from './repository'

const messages: Record<string, string> = {
  invalid_code: 'Código não encontrado. Confira com seu par.',
  couple_full: 'Esse espaço já tem duas pessoas.',
  already_member: 'Você já faz parte de um espaço.',
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_taken: 'Já existe uma conta com esse e-mail. Entre com ela.',
  weak_password: 'A senha precisa ter pelo menos 6 caracteres.',
}

/** User-facing message for any thrown error. */
export function errorMessage(e: unknown): string {
  if (e instanceof RepoError && messages[e.code]) return messages[e.code]
  if (e instanceof TypeError) return 'Sem conexão. Verifique a internet e tente de novo.'
  return 'Algo deu errado. Tente de novo.'
}
