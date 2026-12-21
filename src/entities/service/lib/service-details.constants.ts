import { EXTRA_SERVICE_DETAILS } from "@/entities/service/lib/service-care.constants";

// constant
export interface IServiceDetails {
  goal: string;
  forWhom: string[];
  effects: string[];
  contraindications: string[];
  preparation: string[];
  aftercare?: string[];
}

export const SERVICE_DETAILS: Record<string, IServiceDetails> = {
  "Classic back massage": {
    "goal": "Relieves tension in the back, neck and shoulder muscles, improves posture and overall well-being.",
    "forWhom": [
      "Sedentary work, lower back and neck pain",
      "Stress and fatigue at the end of the week",
      "Prevention of muscle blocks"
    ],
    "effects": [
      "Less muscle tension",
      "Better blood circulation in the back",
      "A feeling of lightness and calm"
    ],
    "contraindications": [
      "High temperature, acute infectious and inflammatory diseases",
      "Open wounds, dermatitis, fungal and other skin lesions in the massage area",
      "Thrombosis, acute thrombophlebitis",
      "Oncological diseases: only with a doctor's approval",
      "Pregnancy: consult a doctor and the master first",
      "Acute back pain of unknown origin: see a doctor first",
      "Flare-up of a hernia or protrusion: only with the doctor's approval"
    ],
    "preparation": [
      "Do not eat a heavy meal 1–1.5 hours before the session",
      "Tell the master about injuries and sore spots",
      "Wear comfortable clothes; we provide blankets and towels"
    ]
  },
  "Anti-cellulite massage": {
    "goal": "Intensive work on the skin and subcutaneous tissue: improves tone, microcirculation and body contours.",
    "forWhom": [
      "You want to improve the skin of the thighs and buttocks",
      "As part of a complex programme: exercise, hydration, nutrition"
    ],
    "effects": [
      "Better skin tone and firmness",
      "Activated lymph flow",
      "A visible effect usually comes after a course, not a single session"
    ],
    "contraindications": [
      "High temperature, acute infectious and inflammatory diseases",
      "Open wounds, dermatitis, fungal and other skin lesions in the massage area",
      "Thrombosis, acute thrombophlebitis",
      "Oncological diseases: only with a doctor's approval",
      "Pregnancy: consult a doctor and the master first",
      "Varicose veins in the massage area",
      "Kidney diseases, acute lymph flow disorders",
      "Fresh bruises and swelling of unknown origin"
    ],
    "preparation": [
      "Drink water an hour before the session",
      "Light redness and bruising are possible after the treatment; this is normal if they pass quickly",
      "A course is usually 8–10 sessions; ask the master"
    ]
  },
  "Sports massage": {
    "goal": "Recovery after exercise and muscle preparation for training and competitions.",
    "forWhom": [
      "People who train regularly",
      "Running, gym, team sports",
      "A feeling of sore muscles after exercise"
    ],
    "effects": [
      "Faster muscle recovery",
      "Less muscle soreness",
      "Better joint mobility"
    ],
    "contraindications": [
      "High temperature, acute infectious and inflammatory diseases",
      "Open wounds, dermatitis, fungal and other skin lesions in the massage area",
      "Thrombosis, acute thrombophlebitis",
      "Oncological diseases: only with a doctor's approval",
      "Pregnancy: consult a doctor and the master first",
      "Fresh sprains, tears and acute injuries",
      "Severe joint pain after a blow or fall: get a diagnosis first",
      "Intense training on the day of the session is not recommended"
    ],
    "preparation": [
      "Tell us when your last workout was and where it hurts",
      "Bring comfortable sportswear",
      "After the session, drink water and let your body rest"
    ]
  },
  "Aromatherapy relax": {
    "goal": "A gentle massage with essential oils for deep relaxation and better sleep.",
    "forWhom": [
      "Constant stress, anxiety, sleep problems",
      "You simply want to rest and recharge"
    ],
    "effects": [
      "Calms the nervous system",
      "Muscle relaxation",
      "The pleasant effect of aroma"
    ],
    "contraindications": [
      "High temperature, acute infectious and inflammatory diseases",
      "Open wounds, dermatitis, fungal and other skin lesions in the massage area",
      "Thrombosis, acute thrombophlebitis",
      "Oncological diseases: only with a doctor's approval",
      "Pregnancy: consult a doctor and the master first",
      "Allergy to essential oils and cosmetics: tell the master in advance",
      "Bronchial asthma: only after consulting a doctor",
      "Increased sensitivity to smells, migraine in the acute period"
    ],
    "preparation": [
      "Tell the master which scents you dislike or are allergic to",
      "Switch off your phone: this time is only for you",
      "Do not plan anything complicated after the session"
    ]
  },
  "Facial massage": {
    "goal": "Gentle work on the facial muscles and skin: relieves tension and improves complexion.",
    "forWhom": [
      "Tiredness and puffiness of the face",
      "Tension in the jaw and temples",
      "Skin care"
    ],
    "effects": [
      "Relaxes facial muscles",
      "Better blood flow in the skin",
      "A fresher look"
    ],
    "contraindications": [
      "High temperature, acute infectious and inflammatory diseases",
      "Open wounds, dermatitis, fungal and other skin lesions in the massage area",
      "Thrombosis, acute thrombophlebitis",
      "Oncological diseases: only with a doctor's approval",
      "Pregnancy: consult a doctor and the master first",
      "Acne flare-ups, herpes, recent cosmetic procedures",
      "Acute inflammation on the face, toothache, sinusitis",
      "Allergy to oils and creams"
    ],
    "preparation": [
      "Come without makeup or let the master remove it",
      "Tell us about allergies and sensitive skin",
      "Avoid tanning beds and peels on the day of the session"
    ]
  },
  "Consultation with a master": {
    "goal": "A short talk with the master: what bothers you, which treatment suits you and whether there are any precautions.",
    "forWhom": [
      "It is your first visit and you are not sure what to choose",
      "You have pain, an injury or a chronic problem"
    ],
    "effects": [
      "Personalised recommendations",
      "A clear treatment plan"
    ],
    "contraindications": [
      "No contraindications: this is a conversation and an assessment without massage"
    ],
    "preparation": [
      "Remember where and when it hurts",
      "Bring your doctors' reports if you have any"
    ]
  },
  "Physiotherapist consultation": {
    "goal": "An assessment of the musculoskeletal system with exercise and care recommendations.",
    "forWhom": [
      "Pain in the back, neck or joints",
      "Recovery after injuries",
      "A sedentary lifestyle"
    ],
    "effects": [
      "Understanding the causes of discomfort",
      "Personal recommendations and exercises"
    ],
    "contraindications": [
      "No contraindications. This is a consultation, not treatment; if there are worrying symptoms, the doctor will refer you to a specialist"
    ],
    "preparation": [
      "Comfortable clothes for the examination",
      "Test results, if you have any"
    ]
  },
  "Detailed musculoskeletal examination": {
    "goal": "A thorough examination of posture, joint mobility and spine with a summary plan.",
    "forWhom": [
      "Chronic pain or stiffness",
      "Posture problems",
      "Before starting a massage or training course"
    ],
    "effects": [
      "A full picture of the state of your musculoskeletal system",
      "Clear recommendations for the next steps"
    ],
    "contraindications": [
      "No contraindications. This is an examination; the diagnosis and treatment are prescribed by a doctor"
    ],
    "preparation": [
      "Clothes that allow the back and joints to be examined",
      "Results of previous examinations"
    ]
  },
};

export const GENERIC_DETAILS: IServiceDetails = {
  goal: "Ask the master for the details of the treatment before booking.",
  forWhom: ["Anyone who wants to look after themselves and recover"],
  effects: ["Relaxation and recovery"],
  contraindications: ["High temperature, acute infectious and inflammatory diseases","Open wounds and skin lesions in the massage area","Thrombosis, oncological diseases and pregnancy: only after consulting a doctor"],
  preparation: ["Tell the master about injuries, allergies and how you feel"],
};

Object.assign(SERVICE_DETAILS, EXTRA_SERVICE_DETAILS);

export const MEDICAL_NOTE = "This information is for reference and does not replace a doctor's advice. If you are unsure whether a treatment suits you, consult a doctor or the master first.";
