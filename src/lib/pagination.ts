export function buildPageButtons(current: number, total: number): (number | '…')[] {
  const pages: (number | '…')[] = []
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - current) <= 1) pages.push(n)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return pages
}
