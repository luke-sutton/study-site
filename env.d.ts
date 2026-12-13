/// <reference types="vite/client" />

/** Built by the content-index plugin in vite.config.ts */
declare module 'virtual:content-index' {
  const index: {
    notes: { topic: string; slug: string; order: number; title: string; path: string }[]
    /** Per topic: question counts by type, [easy, medium, hard] */
    questions: Record<string, { choice: number[]; text: number[] }>
    /** Per topic: flashcard count */
    flashcards: Record<string, number>
  }
  export default index
}
