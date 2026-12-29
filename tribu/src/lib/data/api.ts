import type {
  Child, DailyLog, Doc, House, Post, Profile, Session, Stock3, Supply,
} from '../types'

/**
 * Contrato unico de datos.
 *
 * Hay dos implementaciones:
 *  - demo.ts     -> localStorage, datos de ejemplo. Sin backend, para feedback.
 *  - supabase.ts -> Postgres + Auth + Storage con RLS.
 *
 * Toda la UI habla SOLO con esta interfaz. Cambiar de backend es cambiar
 * una variable de entorno (VITE_BACKEND).
 */
export interface DataApi {
  readonly kind: 'demo' | 'supabase'

  // --- sesion -------------------------------------------------------
  getSession(): Promise<Session | null>
  /**
   * Acceso por email, sin contrasena.
   *  - demo     -> entra directamente y devuelve la sesion.
   *  - supabase -> envia un enlace magico y devuelve 'link-sent'.
   * Si el email no esta invitado, lanza un error con mensaje para el usuario.
   */
  signIn(email: string): Promise<Session | 'link-sent'>
  signOut(): Promise<void>
  /** Avisa cuando la sesion cambia (p.ej. al volver del enlace del email). */
  onAuthChange?(cb: () => void): () => void
  /** Solo demo: entrar como un usuario de ejemplo sin contrasena. */
  demoAccounts?(): Promise<Array<{ email: string; label: string; role: string }>>
  resetDemo?(): Promise<void>
  /** Solo demo: la casa antes de iniciar sesion, para pintar el tema en el login. */
  previewHouse?(): Promise<House | null>

  // --- ficheros -----------------------------------------------------
  /** Sube un fichero y devuelve la ruta interna que se guarda en la BD. */
  uploadFile(bucket: 'papeles' | 'fotos', path: string, file: File): Promise<string>
  /** Convierte una ruta interna en una URL temporal para abrir o descargar. */
  fileUrl(ref: string | null): Promise<string | null>

  // --- casa ---------------------------------------------------------
  updateHouse(patch: Partial<House>): Promise<House>

  // --- ninos --------------------------------------------------------
  listChildren(opts?: { includeInactive?: boolean }): Promise<Child[]>
  getChild(id: string): Promise<Child | null>
  saveChild(child: Partial<Child> & { id?: string }): Promise<Child>
  setChildActive(id: string, active: boolean): Promise<void>
  /**
   * Cierre de curso: pasa la casa al curso siguiente, da de baja a quien se
   * va y les anota el curso de salida (que es lo que cierra su ventana del
   * blog). Devuelve la casa actualizada.
   */
  closeSchoolYear(nextYear: string, leavingChildIds: string[]): Promise<House>
  /**
   * Borrado DEFINITIVO de un peque y de todo su rastro: dias, caja y
   * papeles. Irreversible. Para cuando se va de la casa esta `setChildActive`,
   * que conserva el historial.
   */
  deleteChild(id: string): Promise<void>

  // --- familias -----------------------------------------------------
  listProfiles(): Promise<Profile[]>
  saveProfile(p: Partial<Profile> & { id?: string }): Promise<Profile>
  removeProfile(id: string): Promise<void>

  // --- registro diario ---------------------------------------------
  getLogs(date: string): Promise<DailyLog[]>
  getChildLogs(childId: string, limit?: number): Promise<DailyLog[]>
  saveLog(childId: string, date: string, patch: Partial<DailyLog>): Promise<DailyLog>

  // --- caja ---------------------------------------------------------
  listSupplies(childId?: string): Promise<Supply[]>
  setSupply(childId: string, item: string, level: Stock3): Promise<Supply>
  addSupplyItem(childId: string, label: string): Promise<Supply>
  removeSupplyItem(id: string): Promise<void>

  // --- blog ---------------------------------------------------------
  listPosts(): Promise<Post[]>
  savePost(p: Partial<Post> & { id?: string }): Promise<Post>
  deletePost(id: string): Promise<void>

  // --- documentos y notas -------------------------------------------
  listDocs(): Promise<Doc[]>
  saveDoc(d: Partial<Doc> & { id?: string }): Promise<Doc>
  deleteDoc(id: string): Promise<void>
}
