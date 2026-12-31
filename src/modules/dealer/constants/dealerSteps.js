export const DEALER_STEPS = [
  { id: 1, key: "plan", label: "Plan" },
  { id: 2, key: "business", label: "Business" },
  { id: 3, key: "branding", label: "Branding" },
  { id: 4, key: "location", label: "Location" },
  { id: 5, key: "hours", label: "Hours" },
  { id: 6, key: "preview", label: "Preview" },
  { id: 7, key: "review", label: "Review" },
  { id: 8, key: "payment", label: "Payment" },
  { id: 9, key: "done", label: "Done" },
];

export const INITIAL_DRAFT = {
  currentStep: 1,
  status: "draft",

  business: {},
  branding: {},
  location: {},
  hours: [],

  plan: {
    id: "",
    name: "",
    price: 0,
    billing: "Monthly",
    durationDays: 0,
  },

  selectedPlan: {
    plan: null,
    planNameSnapshot: "",
    durationDays: 0,
    amount: 0,
  },

  selectedAddOns: [],
  addOnSubscriptions: [],

  payment: {
    paymentMethod: "",
  },
};
