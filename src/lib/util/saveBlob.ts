export function saveBlob(blob: Blob, saveAs: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = saveAs;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // WHY: safe at once, because the browser has taken the download by the time click() returns.
  URL.revokeObjectURL(url);
}
