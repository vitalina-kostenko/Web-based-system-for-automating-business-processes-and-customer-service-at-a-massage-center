export const GIFT_MIN = 200;
export const GIFT_MAX = 10000;
export const GIFT_MESSAGE_MAX = 160;
export const GIFT_RECIPIENT_MAX = 40;
export const GIFT_DESIGNS = ["stones", "waves", "leaves"] as const;

export type GiftDesign = (typeof GIFT_DESIGNS)[number];

export const REFERRAL_BONUS = 100;
export const REFERRAL_MIN_PRICE = 300;
