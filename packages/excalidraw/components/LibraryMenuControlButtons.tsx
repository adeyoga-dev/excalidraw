import clsx from "clsx";

import { useAppProps } from "./App.context";
import LibraryMenuBrowseButton from "./LibraryMenuBrowseButton";

import type { ExcalidrawProps, UIAppState } from "../types";

export const LibraryMenuControlButtons = ({
  libraryReturnUrl,
  theme,
  id,
  style,
  children,
  className,
}: {
  libraryReturnUrl: ExcalidrawProps["libraryReturnUrl"];
  theme: UIAppState["theme"];
  id: string;
  style: React.CSSProperties;
  children?: React.ReactNode;
  className?: string;
}) => {
  const { UIOptions } = useAppProps();
  const showBrowseButton = UIOptions.libraryOnline !== false;
  if (!showBrowseButton && !children) {
    return null;
  }

  return (
    <div
      className={clsx("library-menu-control-buttons", className)}
      style={style}
    >
      {showBrowseButton && (
        <LibraryMenuBrowseButton
          id={id}
          libraryReturnUrl={libraryReturnUrl}
          theme={theme}
        />
      )}
      {children}
    </div>
  );
};
