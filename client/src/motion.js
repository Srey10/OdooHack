/* Shared motion constants for Framer Motion */

export const springPop = { type: "spring", stiffness: 240, damping: 26 };

export const easeOutExpo = [0.16, 1, 0.3, 1];
export const easeOutQuart = [0.25, 1, 0.5, 1];
export const easeInOutCubic = [0.65, 0, 0.35, 1];

/* Common spring configs used across sections */
export const springConfigs = {
  heroSlider: { type: "spring", stiffness: 210, damping: 24 },
  heroInview: { type: "spring", stiffness: 200, damping: 26 },
  trustBadge: { type: "spring", stiffness: 220, damping: 22 },
  trustCard: { type: "spring", stiffness: 200, damping: 26 },
  trustHighlight: { type: "spring", stiffness: 170, damping: 26 },
  trustPhoto: { type: "spring", stiffness: 260, damping: 26 },
  modulesRow: { type: "spring", stiffness: 190, damping: 26 },
  modulesArrow: { type: "spring", stiffness: 300, damping: 20 },
  platformIcon: { type: "spring", stiffness: 240, damping: 20 },
  platformCard: { type: "spring", stiffness: 180, damping: 26 },
  platformHover: { type: "spring", stiffness: 300, damping: 22 },
  statsCell: { type: "spring", stiffness: 180, damping: 24 },
  testimonialCard: { type: "spring", stiffness: 180, damping: 26 },
  testimonialHover: { type: "spring", stiffness: 300, damping: 22 },
  footerCta: { type: "spring", stiffness: 200, damping: 24 },
  modalBackdrop: { type: "spring", stiffness: 240, damping: 30 },
  modalPanel: { type: "spring", stiffness: 240, damping: 26 },
  menuBackdrop: { type: "spring", stiffness: 260, damping: 30 },
  menuPanel: { type: "spring", stiffness: 220, damping: 28 },
  menuLinks: { type: "spring", stiffness: 200, damping: 26 },
  xRotate: { type: "spring", stiffness: 300, damping: 18 },
  tabIndicator: { type: "spring", stiffness: 300, damping: 26 },
};
