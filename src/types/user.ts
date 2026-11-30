export interface User {
  id: number
  first_name: string
  last_name: string
  username: string
  email: string
  status: boolean
  created_at: string
}

export interface UserPayload {
  first_name: string
  last_name: string
  username: string
  email: string
  password?: string
  password_confirmation?: string
  status: boolean
}

export interface PaginatedUsers {
  data: User[]
  total: number
  per_page: number
  current_page: number
  last_page: number
}
