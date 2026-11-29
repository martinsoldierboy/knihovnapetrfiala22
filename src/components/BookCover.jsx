import React, { useEffect, useRef, useState } from 'react';
import { fetchCoverImageFallback, normalizeObalkyCoverUrl, normalizeToIsbn13 } from '../services/bookApi';

export default function BookCover({ book, placeholder }) {
  const isbn = String(book.isbn ?? '');
  const cnb = book.cnb || '';
  const title = book.title || '';
  const savedCover = normalizeObalkyCoverUrl(book.coverImage);

  return (
    <CoverImage
      key={JSON.stringify([isbn, cnb, title, savedCover])}
      isbn={isbn}
      cnb={cnb}
      title={title}
      savedCover={savedCover}
      placeholder={placeholder}
    />
  );
}

function CoverImage({ isbn, cnb, title, savedCover, placeholder }) {
  const cleanIsbn = normalizeToIsbn13(isbn);
  const openLibraryCover = /^97[89]\d{10}$/.test(cleanIsbn)
    ? `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-M.jpg?default=false`
    : null;
  const [src, setSrc] = useState(savedCover || openLibraryCover);
  const [lookup, setLookup] = useState(false);
  const placeholderRef = useRef(null);

  useEffect(() => {
    if (src || lookup || !placeholderRef.current) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setLookup(true);
      }
    }, { rootMargin: '150px' });

    observer.observe(placeholderRef.current);
    return () => observer.disconnect();
  }, [src, lookup]);

  useEffect(() => {
    if (!lookup) return;

    let active = true;
    fetchCoverImageFallback(isbn, title, cnb).then(cover => {
      if (active && cover && cover !== savedCover) setSrc(cover);
    });

    return () => { active = false; };
  }, [lookup, isbn, title, cnb, savedCover]);

  if (!src) return <div ref={placeholderRef} className="w-full h-full">{placeholder}</div>;

  return (
    <img
      key={src}
      src={src}
      alt={title ? `Obálka knihy ${title}` : 'Obálka knihy'}
      className="w-full h-full object-cover"
      loading="lazy"
      onLoad={event => {
        if (event.currentTarget.naturalWidth <= 1) {
          setSrc(src === savedCover && src !== openLibraryCover ? openLibraryCover : null);
        }
      }}
      onError={() => setSrc(src === savedCover && src !== openLibraryCover ? openLibraryCover : null)}
    />
  );
}
