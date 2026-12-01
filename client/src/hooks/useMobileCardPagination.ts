import { useEffect, useState } from "react";

const MOBILE_BREAKPOINT = "(max-width: 639px)";
const MOBILE_CARD_LIMIT = 4;

export default function useMobileCardPagination<T>(items: T[]) {
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia(MOBILE_BREAKPOINT).matches,
  );
  const [requestedPage, setRequestedPage] = useState(1);

  useEffect(() => {
    const breakpoint = window.matchMedia(MOBILE_BREAKPOINT);
    const updateIsMobile = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };

    breakpoint.addEventListener("change", updateIsMobile);
    return () => breakpoint.removeEventListener("change", updateIsMobile);
  }, []);

  const shouldPaginate = isMobile && items.length > MOBILE_CARD_LIMIT;
  const totalPages = shouldPaginate ? items.length : 1;
  const currentPage = Math.min(requestedPage, totalPages);
  const visibleItems = shouldPaginate
    ? items.slice(currentPage - 1, currentPage)
    : items;

  return {
    visibleItems,
    resetPage: () => setRequestedPage(1),
    pagination: shouldPaginate
      ? {
          currentPage,
          totalPages,
          onPageChange: setRequestedPage,
          totalItems: items.length,
          pageSize: 1,
          siblingCount: 0,
        }
      : null,
  };
}
