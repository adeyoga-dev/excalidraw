import { CaptureUpdateAction } from "@excalidraw/history";

import { LibraryIcon } from "../components/icons";
import { createLibraryItem } from "../data/library";
import { t } from "../i18n";

import { register } from "./register";

export const actionAddToLibrary = register({
  name: "addToLibrary",
  icon: LibraryIcon,
  trackEvent: { category: "element" },
  perform: async (_elements, appState, _, app) => {
    const selectedElements = app.scene.getSelectedElements({
      selectedElementIds: appState.selectedElementIds,
      includeBoundTextElement: true,
      includeElementsInFrames: true,
    });

    try {
      const item = createLibraryItem(selectedElements, app.files);
      await app.library.setLibrary((items) => [item, ...items]);
      return {
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
        appState: {
          ...appState,
          toast: { message: t("toast.addedToLibrary") },
        },
      };
    } catch (error) {
      return {
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
        appState: {
          ...appState,
          errorMessage:
            error instanceof Error
              ? error.message
              : t("alerts.errorAddingToLibrary"),
        },
      };
    }
  },
  label: "labels.addToLibrary",
});
