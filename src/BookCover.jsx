import React, { useEffect, useState } from 'react';
import { fetchCoverFromObalkyKnih, fetchFromGoogleBooks, normalizeObalkyCoverUrl, normalizeToIsbn13 } from '../services/bookApi';

export default function BookCover({ book, placeholder }) {
  return <CoverImage key={JSON.stringify([book.isbn, book.cnb, book.title, book.coverImage])} book={book} placeholder={placeholder} />;
}

function CoverImage({ book, placeholder }) {
  const isbn = normalizeToIsbn13(String(book.isbn ?? ''));
  const saved = normalizeObalkyCoverUrl(book.coverImage);
  const savedImage = saved && !/obalkyknih\.cz\/view(?:\?|$)/i.test(saved) ? saved : null;
  const openLibrary = /^97[89]\d{10}$/.test(isbn)
    ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
    : null;
  const [src, setSrc] = useState(savedImage || openLibrary);
  const [stage, setStage] = useState(savedImage ? 0 : 1);

  useEffect(() => {
    if (src || stage !== 2) return;
    let active = true;
    async function findCover() {
      const obalky = await fetchCoverFromObalkyKnih(isbn, book.cnb);
      if (!active) return;
      if (obalky?.coverUrl && obalky.coverUrl !== savedImage) {
        setSrc(obalky.coverUrl);
      } else {
        setStage(3);
      }
    }
    findCover();
    return () => { active = false; };
  }, [src, stage, isbn, book.cnb, savedImage]);

  useEffect(() => {
    if (src || stage !== 3) return;
    let active = true;
    async function findCover() {
      const result = isbn ? await fetchFromGoogleBooks(isbn) : null;
      const byTitle = !result?.coverImage && book.title ? await fetchFromGoogleBooks(book.title) : null;
      if (active) {
        setSrc(result?.coverImage || byTitle?.coverImage || null);
        setStage(4);
      }
    }
    findCover();
    return () => { active = false; };
  }, [src, stage, isbn, book.title]);

  useEffect(() => {
    if (!src && stage === 1) setStage(2);
  }, [src, stage]);

  const handleError = () => {
    if (stage === 0) {
      setSrc(openLibrary);
      setStage(1);
    } else {
      setSrc(null);
      setStage(stage === 1 ? 2 : stage === 2 ? 3 : 4);
    }
  };

  if (!src) return placeholder;
  return <img src={src} alt={book.title ? `Obálka knihy ${book.title}` : 'Obálka knihy'} className="w-full h-full object-contain" loading="lazy" onError={handleError} onLoad={event => { if (event.currentTarget.naturalWidth <= 1) handleError(); }} />;
}
