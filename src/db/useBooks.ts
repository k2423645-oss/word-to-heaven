import { useEffect, useState } from 'react'
import { db } from './db'
import { getBooks } from './bibleQueries'
import type { BibleBook } from '../types/bible'

let cache: BibleBook[] | null = null

/** 책 목록 (66권). 로딩 중 null */
export function useBooks(): BibleBook[] | null {
  const [books, setBooks] = useState<BibleBook[] | null>(cache)
  useEffect(() => {
    if (cache) return
    getBooks(db).then((list) => {
      if (list.length) cache = list
      setBooks(list)
    })
  }, [])
  return books
}
