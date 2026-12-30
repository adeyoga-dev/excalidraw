// The standalone app runs locally unless a deployment enables online features.
export const isOfflineApp = import.meta.env.VITE_APP_OFFLINE !== "false";
