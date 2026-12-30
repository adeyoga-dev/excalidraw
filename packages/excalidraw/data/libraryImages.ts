import { isInitializedImageElement } from "@excalidraw/element";

import type { LibraryItem, LibraryItems, BinaryFiles } from "../types";

export const getLibraryImageFiles = (
  elements: LibraryItem["elements"],
  source?: BinaryFiles,
): BinaryFiles | undefined => {
  const files: BinaryFiles = Object.create(null);
  for (const element of elements) {
    if (!isInitializedImageElement(element)) {
      continue;
    }
    const file = source?.[element.fileId];
    if (
      file?.id === element.fileId &&
      typeof file.dataURL === "string" &&
      file.dataURL.startsWith("data:image/")
    ) {
      files[element.fileId] = file;
    }
  }
  return Object.keys(files).length ? files : undefined;
};

export const getLibraryItemsFiles = (items: LibraryItems): BinaryFiles | null =>
  items.some((item) => item.files)
    ? Object.assign(Object.create(null), ...items.map((item) => item.files))
    : null;
