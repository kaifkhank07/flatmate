import { create } from "zustand";

interface MobileNavbarState {
  isMobileNavbarVisible: boolean;
  mobileNavbarHeight: number;
  isNearTop: boolean;
  stickyContactOffset: number;
  setMobileNavbarVisible: (visible: boolean, height?: number, nearTop?: boolean) => void;
  setStickyContactOffset: (offset: number) => void;
}

export const useMobileNavbarStore = create<MobileNavbarState>((set) => ({
  isMobileNavbarVisible: true,
  mobileNavbarHeight: 64,
  isNearTop: true,
  stickyContactOffset: 0,
  setMobileNavbarVisible: (visible, height, nearTop) =>
    set((state) => {
      const newHeight = height !== undefined ? height : state.mobileNavbarHeight;
      const newNearTop = nearTop !== undefined ? nearTop : state.isNearTop;

      if (
        state.isMobileNavbarVisible === visible &&
        state.mobileNavbarHeight === newHeight &&
        state.isNearTop === newNearTop
      ) {
        return state;
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("mobile-navbar-visibility", {
            detail: { visible, height: newHeight, isNearTop: newNearTop },
          })
        );
      }

      return {
        isMobileNavbarVisible: visible,
        mobileNavbarHeight: newHeight,
        isNearTop: newNearTop,
      };
    }),
  setStickyContactOffset: (offset) =>
    set((state) =>
      state.stickyContactOffset === offset ? state : { stickyContactOffset: offset }
    ),
}));
